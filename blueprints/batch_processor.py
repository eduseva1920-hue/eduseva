"""
Batch PDF/MD → JSON Processor Blueprint
=========================================
Automates batch conversion of multiple PDFs/Markdown files into MCQ JSON format
using the unified Free LLM API.
"""

import os
import json
import time
import uuid
import threading
from datetime import datetime
from flask import (
    Blueprint, request, Response, stream_with_context,
    jsonify, render_template, send_file
)
from extractor.free_llm import (
    extract_from_pdf,
    extract_from_text,
    TABLE_MCQ_PROMPT,
    FREE_LLM_API_BASE_URL
)

batch_bp = Blueprint("batch", __name__)

# --- Shared state for active batch jobs ---
_jobs = {}
_jobs_lock = threading.Lock()

# --- Output directory ---
_DATA_DIR = os.path.abspath(
    os.environ.get("EDUSEVA_DATA_DIR", os.path.join(os.path.dirname(os.path.dirname(__file__)), "data"))
)
BATCH_OUTPUT_DIR = os.path.join(_DATA_DIR, "temp_uploads", "batch_json")
BATCH_UPLOAD_DIR = os.path.join(_DATA_DIR, "temp_uploads", "batch_uploads")
os.makedirs(BATCH_OUTPUT_DIR, exist_ok=True)
os.makedirs(BATCH_UPLOAD_DIR, exist_ok=True)

def _add_log(job_id, msg):
    """Add a timestamped log message to the job."""
    with _jobs_lock:
        if job_id in _jobs:
            if "logs" not in _jobs[job_id]:
                _jobs[job_id]["logs"] = []
            _jobs[job_id]["logs"].append({
                "time": time.time(),
                "msg": msg
            })

def _clean_json_response(text):
    """Extract valid JSON array from LLM response."""
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    start = text.find('[')
    end = text.rfind(']')
    if start != -1 and end != -1 and end > start:
        text = text[start:end + 1]
    return text

def _validate_json(text):
    """Validate and parse JSON."""
    cleaned = _clean_json_response(text)
    try:
        data = json.loads(cleaned)
        if isinstance(data, list):
            return data, None
        return None, "Response is not a JSON array"
    except json.JSONDecodeError as e:
        return None, f"Invalid JSON: {str(e)}"

def _process_file(file_path, model_name, temperature, system_instruction="", custom_instruction="", job_id=None, base_url=None, api_key=None):
    """Process a single file using the unified Free LLM API."""
    filename = os.path.basename(file_path)
    ext = os.path.splitext(filename)[1].lower()

    prompt = system_instruction if system_instruction else TABLE_MCQ_PROMPT

    try:
        if ext == '.pdf':
            with open(file_path, 'rb') as f:
                content_bytes = f.read()
            response_chunks = list(extract_from_pdf(
                pdf_bytes=content_bytes,
                model_name=model_name,
                system_prompt=prompt,
                custom_instruction=custom_instruction,
                stream=False,
                base_url=base_url,
                api_key=api_key
            ))
        else:
            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    content_text = f.read()
            except UnicodeDecodeError:
                with open(file_path, 'r', encoding='cp1252', errors='ignore') as f:
                    content_text = f.read()

            response_chunks = list(extract_from_text(
                text=content_text,
                model_name=model_name,
                system_prompt=prompt,
                custom_instruction=custom_instruction,
                stream=False,
                base_url=base_url,
                api_key=api_key
            ))

        if not response_chunks:
            return None, 0, "No response from API"

        result_text = "".join(response_chunks)
        parsed, error = _validate_json(result_text)

        if parsed is not None:
            return parsed, len(parsed), None
        return None, 0, error

    except Exception as e:
        return None, 0, str(e)

def _run_batch_job(job_id, file_paths, model_name, delay_seconds, temperature,
                   system_instruction="", custom_instruction="", base_url=None, api_key=None):
    """Background thread for batch processing."""
    timestamp = datetime.now().strftime("%Y-%m-%d_%H%M%S")
    output_dir = os.path.join(BATCH_OUTPUT_DIR, timestamp)
    os.makedirs(output_dir, exist_ok=True)

    with _jobs_lock:
        _jobs[job_id]["output_dir"] = output_dir
        _jobs[job_id]["timestamp"] = timestamp

    _add_log(job_id, f"🚀 Started batch job with {len(file_paths)} files.")
    _add_log(job_id, f"Using model: {model_name}")

    master_json = []
    total_files = len(file_paths)

    for i, file_path in enumerate(file_paths):
        filename = os.path.basename(file_path)
        basename = os.path.splitext(filename)[0]

        with _jobs_lock:
            _jobs[job_id]["current_index"] = i
            _jobs[job_id]["current_file"] = filename
            _jobs[job_id]["status"] = "processing"
            _jobs[job_id]["files"][i]["status"] = "processing"

        _add_log(job_id, f"Processing [{i+1}/{total_files}]: {filename}")

        parsed, q_count, error = _process_file(
            file_path, model_name, temperature,
            system_instruction, custom_instruction, job_id,
            base_url=base_url, api_key=api_key
        )

        if parsed is not None:
            json_path = os.path.join(output_dir, f"{basename}.json")
            with open(json_path, 'w', encoding='utf-8') as f:
                json.dump(parsed, f, ensure_ascii=False, indent=2)

            master_json.extend(parsed)

            with _jobs_lock:
                _jobs[job_id]["files"][i]["status"] = "done"
                _jobs[job_id]["files"][i]["question_count"] = q_count
                _jobs[job_id]["files"][i]["json_path"] = json_path
                _jobs[job_id]["files"][i]["json_data"] = parsed
                _jobs[job_id]["completed"] += 1
                _jobs[job_id]["total_questions"] += q_count
                _jobs[job_id]["latest_json"] = parsed
                _add_log(job_id, f"✅ Success: {q_count} items from {filename}")
        else:
            with _jobs_lock:
                _jobs[job_id]["files"][i]["status"] = "failed"
                _jobs[job_id]["files"][i]["error"] = error
                _jobs[job_id]["failed"] += 1
                _add_log(job_id, f"❌ Failed: {filename} - {error}")

        if i < total_files - 1:
            time.sleep(delay_seconds)

    with _jobs_lock:
        _jobs[job_id]["status"] = "completed"
        master_path = os.path.join(output_dir, "master.json")
        with open(master_path, 'w', encoding='utf-8') as f:
            json.dump(master_json, f, ensure_ascii=False, indent=2)
        _jobs[job_id]["master_json_path"] = master_path
        _jobs[job_id]["master_json"] = master_json
        _add_log(job_id, f"🎉 Batch completed! Total questions: {_jobs[job_id]['total_questions']}")

@batch_bp.route("/")
def batch_page():
    return render_template("batch_processor.html", active_page="batch")

@batch_bp.route("/default-prompt")
def default_prompt():
    return jsonify({"prompt": TABLE_MCQ_PROMPT})

@batch_bp.route("/api-keys/status", methods=["GET", "POST"])
def check_api_keys():
    """Checks Gemini API connectivity by making a minimal request."""
    try:
        import requests
        from extractor.free_llm import _call_free_llm_api

        list(_call_free_llm_api(
            contents=[{"role": "user", "parts": [{"text": "hello"}]}],
            model_name="gemini-2.5-flash",
            system_instruction="You are a helpful assistant.",
            stream=False,
            temperature=0.0
        ))
        return jsonify({"keys": [{"index": 0, "key": "Gemini API", "status": "Connected", "color": "#22c55e"}]})
    except requests.exceptions.ConnectionError:
        return jsonify({"keys": [{"index": 0, "key": "Gemini API", "status": "Error", "color": "#ef4444", "message": "Failed to connect to Gemini API."}]})
    except requests.exceptions.Timeout:
        return jsonify({"keys": [{"index": 0, "key": "Gemini API", "status": "Error", "color": "#ef4444", "message": "Gemini API request timed out."}]})
    except Exception as e:
        return jsonify({"keys": [{"index": 0, "key": "Gemini API", "status": "Error", "color": "#ef4444", "message": f"API check failed: {str(e)}"}]})

@batch_bp.route("/start", methods=["POST"])
def start_batch():
    model_name = request.form.get("model", "gemini-2.5-flash")
    delay_seconds = float(request.form.get("delay", "3"))
    temperature = float(request.form.get("temperature", "0.0"))
    directory_path = request.form.get("directory_path", "").strip()
    system_instruction = request.form.get("system_instruction", "").strip()
    custom_instruction = request.form.get("custom_instruction", "").strip()
    custom_base_url = request.form.get("base_url", "").strip()
    custom_api_key = request.form.get("api_key", "").strip()

    SUPPORTED_EXTS = ('.pdf', '.md', '.txt', '.markdown')
    file_paths = []

    if directory_path:
        if not os.path.isdir(directory_path):
            return jsonify({"error": f"Directory not found: {directory_path}"}), 400
        for f in sorted(os.listdir(directory_path)):
            if f.lower().endswith(SUPPORTED_EXTS):
                file_paths.append(os.path.join(directory_path, f))
    else:
        uploaded_files = request.files.getlist("files")
        if not uploaded_files or not uploaded_files[0].filename:
            return jsonify({"error": "No files uploaded"}), 400
        os.makedirs(BATCH_UPLOAD_DIR, exist_ok=True)
        for uploaded in uploaded_files:
            if uploaded.filename and uploaded.filename.lower().endswith(SUPPORTED_EXTS):
                save_path = os.path.join(BATCH_UPLOAD_DIR, uploaded.filename.replace("/", "_").replace("\\", "_"))
                uploaded.save(save_path)
                file_paths.append(save_path)

    if not file_paths:
        return jsonify({"error": "No valid files found"}), 400

    job_id = uuid.uuid4().hex[:12]
    files_info = [{"name": os.path.basename(p), "path": p, "status": "queued", "question_count": 0, "error": ""} for p in file_paths]

    with _jobs_lock:
        _jobs[job_id] = {
            "status": "starting", "model": model_name, "delay": delay_seconds,
            "temperature": temperature, "files": files_info, "total": len(file_paths),
            "completed": 0, "failed": 0, "total_questions": 0, "current_index": -1,
            "current_file": "", "master_json": [], "system_instruction": system_instruction,
            "custom_instruction": custom_instruction,
            "base_url": custom_base_url, "api_key": custom_api_key,
        }

    thread = threading.Thread(
        target=_run_batch_job,
        args=(job_id, file_paths, model_name, delay_seconds, temperature, system_instruction, custom_instruction, custom_base_url, custom_api_key),
        daemon=True
    )
    thread.start()
    return jsonify({"job_id": job_id, "total": len(file_paths)})

@batch_bp.route("/progress/<job_id>")
def batch_progress(job_id):
    def generate():
        while True:
            with _jobs_lock:
                job = _jobs.get(job_id)
                if not job:
                    yield f"data: {json.dumps({'error': 'Job not found'})}\n\n"
                    return
                current_state = {
                    "status": job["status"], "total": job["total"], "completed": job["completed"],
                    "failed": job["failed"], "total_questions": job["total_questions"],
                    "current_index": job["current_index"], "current_file": job["current_file"],
                    "files": [{"name": f["name"], "status": f["status"], "question_count": f.get("question_count", 0), "error": f.get("error", "")} for f in job["files"]],
                    "logs": job.get("logs", []), "latest_json": job.get("latest_json")
                }
            yield f"data: {json.dumps(current_state, ensure_ascii=False)}\n\n"
            if current_state["status"] == "completed":
                return
            time.sleep(0.8)
    return Response(stream_with_context(generate()), mimetype="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

@batch_bp.route("/result/<job_id>")
def get_result(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job: return jsonify({"error": "Job not found"}), 404
    return jsonify({
        "status": job["status"], "total": job["total"], "completed": job["completed"],
        "failed": job["failed"], "total_questions": job["total_questions"],
        "master_json": job.get("master_json", []),
        "files": [{"name": f["name"], "status": f["status"], "question_count": f.get("question_count", 0), "error": f.get("error", ""), "json_data": f.get("json_data")} for f in job["files"]]
    })

@batch_bp.route("/result/<job_id>/<int:file_index>")
def get_file_result(job_id, file_index):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return jsonify({"error": "Job not found"}), 404
        if file_index < 0 or file_index >= len(job["files"]):
            return jsonify({"error": "File index out of range"}), 404
        f = job["files"][file_index]
        return jsonify({
            "name": f["name"],
            "status": f["status"],
            "question_count": f.get("question_count", 0),
            "json_data": f.get("json_data") or [],
        })

@batch_bp.route("/master-json/<job_id>")
def get_master_json(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return jsonify({"error": "Job not found"}), 404
        return jsonify(job.get("master_json", []))

def _retry_failed_job(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return
        job["status"] = "processing"
        failed_indices = [i for i, f in enumerate(job["files"]) if f["status"] == "failed"]
        model_name = job["model"]
        delay_seconds = job["delay"]
        temperature = job["temperature"]
        sys_instr = job.get("system_instruction", "")
        cust_instr = job.get("custom_instruction", "")
        base_url = job.get("base_url") or None
        api_key = job.get("api_key") or None
        output_dir = job.get("output_dir") or BATCH_OUTPUT_DIR

    os.makedirs(output_dir, exist_ok=True)
    _add_log(job_id, f"🔄 Retrying {len(failed_indices)} failed file(s)...")

    for pos, idx in enumerate(failed_indices):
        with _jobs_lock:
            f_info = _jobs[job_id]["files"][idx]
            file_path = f_info["path"]
            filename = f_info["name"]
            f_info["status"] = "processing"
            _jobs[job_id]["current_index"] = idx
            _jobs[job_id]["current_file"] = filename

        parsed, q_count, error = _process_file(
            file_path, model_name, temperature,
            sys_instr, cust_instr, job_id,
            base_url=base_url, api_key=api_key
        )

        with _jobs_lock:
            f_info = _jobs[job_id]["files"][idx]
            if parsed is not None:
                basename = os.path.splitext(filename)[0]
                json_path = os.path.join(output_dir, f"{basename}.json")
                with open(json_path, "w", encoding="utf-8") as jf:
                    json.dump(parsed, jf, ensure_ascii=False, indent=2)
                f_info["status"] = "done"
                f_info["question_count"] = q_count
                f_info["json_path"] = json_path
                f_info["json_data"] = parsed
                f_info["error"] = ""
                _jobs[job_id]["completed"] += 1
                _jobs[job_id]["failed"] = max(0, _jobs[job_id]["failed"] - 1)
                _jobs[job_id]["total_questions"] += q_count
                _jobs[job_id]["latest_json"] = parsed
                _add_log(job_id, f"✅ Retry succeeded: {q_count} items from {filename}")
            else:
                f_info["status"] = "failed"
                f_info["error"] = error
                _add_log(job_id, f"❌ Retry failed: {filename} - {error}")

        if pos < len(failed_indices) - 1:
            time.sleep(delay_seconds)

    with _jobs_lock:
        master_json = []
        for f_info in _jobs[job_id]["files"]:
            if f_info.get("json_data"):
                master_json.extend(f_info["json_data"])
        master_path = os.path.join(output_dir, "master.json")
        with open(master_path, "w", encoding="utf-8") as mf:
            json.dump(master_json, mf, ensure_ascii=False, indent=2)
        _jobs[job_id]["master_json"] = master_json
        _jobs[job_id]["master_json_path"] = master_path
        _jobs[job_id]["status"] = "completed"
        _add_log(job_id, "🎉 Retry run completed!")

@batch_bp.route("/retry/<job_id>", methods=["POST"])
def retry_batch(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return jsonify({"error": "Job not found"}), 404
        failed_count = sum(1 for f in job["files"] if f["status"] == "failed")
        if failed_count == 0:
            return jsonify({"message": "No failed files to retry."})

    threading.Thread(target=_retry_failed_job, args=(job_id,), daemon=True).start()
    return jsonify({"message": f"Retrying {failed_count} failed file(s)..."})

@batch_bp.route("/download/<job_id>")
def download_master(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job: return jsonify({"error": "Job not found"}), 404
        master_path = job.get("master_json_path", "")
    if not master_path or not os.path.exists(master_path):
        return jsonify({"error": "Master JSON not ready"}), 404
    return send_file(master_path, as_attachment=True, download_name=f"batch_results_{job_id}.json", mimetype="application/json")

@batch_bp.route("/list-files", methods=["POST"])
def list_files():
    directory = request.form.get("directory", "").strip()
    if not directory or not os.path.isdir(directory):
        return jsonify({"error": "Invalid directory"}), 400
    SUPPORTED_EXTS = ('.pdf', '.md', '.txt', '.markdown')
    files = []
    for f in sorted(os.listdir(directory)):
        if f.lower().endswith(SUPPORTED_EXTS):
            size = os.path.getsize(os.path.join(directory, f))
            files.append({
                "name": f,
                "size": size,
                "size_mb": f"{size / (1024 * 1024):.2f}",
                "type": os.path.splitext(f)[1].lower(),
            })
    return jsonify({"directory": directory, "count": len(files), "files": files})
