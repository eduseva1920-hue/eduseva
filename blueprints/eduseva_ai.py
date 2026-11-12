"""
EduSeva AI Blueprint
=====================
Extracts MCQs from uploaded PDFs/images using a unified Free LLM API.
Supports Gemini 2.5 Flash, GLM-4.5 Flash, and other local models.
Streams the extracted text back via SSE for real-time display.
Saves complete output to ai_mcq_output.txt for clean transfer.
"""

import os
import uuid
import mimetypes
import io
import requests
import docx
from flask import Blueprint, request, Response, stream_with_context, jsonify, send_file
from extractor.free_llm import (
    extract_from_pdf,
    extract_from_text,
    generate_topic_mcqs,
    MCQ_EXTRACTOR_SYSTEM_PROMPT,
    TABLE_MCQ_PROMPT
)

# ── Global System Prompts for Blueprints ───────────────────────
# We export SYSTEM_PROMPT so that other blueprints (like smart_mcq_ppt)
# can import it without knowing the specific underlying variable name.
SYSTEM_PROMPT = MCQ_EXTRACTOR_SYSTEM_PROMPT

ai_bp = Blueprint("ai", __name__)

# ── Supported MIME types ───────────────────────────────────────
MIME_MAP = {
    ".pdf":  "application/pdf",
    ".jpg":  "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png":  "image/png",
    ".webp": "image/webp",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

def _output_path():
    """Path to the saved AI output file."""
    data_dir = os.path.abspath(
        os.environ.get("EDUSEVA_DATA_DIR", os.path.join(os.path.dirname(os.path.dirname(__file__)), "data"))
    )
    d = os.path.join(data_dir, "temp_uploads")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "ai_mcq_output.txt")

# ═══════════════════════════════════════════════════════════════
#  ROUTES
# ═══════════════════════════════════════════════════════════════

@ai_bp.route("/api/extract", methods=["POST"])
def api_extract():
    """
    Accept PDF/image → send to Free LLM API → stream response via SSE.
    Saves the complete output to ai_mcq_output.txt on the server.
    """
    session_id = uuid.uuid4().hex

    raw_text = request.form.get("raw_text", "").strip()
    model_name = request.form.get("model", "Gemini 2.5 Flash")
    prompt_type = request.form.get("prompt_type", "ppt")
    custom_instruction = request.form.get("custom_instruction", "").strip()
    with_images = request.form.get("with_images") == "true"
    custom_base_url = request.form.get("base_url", "").strip() # New
    custom_api_key = request.form.get("api_key", "").strip() # New

    uploaded_files = request.files.getlist("pdf_file")
    has_files = bool(uploaded_files and any(f and f.filename for f in uploaded_files))

    if not has_files and not raw_text:
        def no_input():
            yield "data: ❌ No files uploaded or raw text provided.\n\n"
            yield "event: done\ndata: error\n\n"
        return Response(stream_with_context(no_input()), mimetype="text/event-stream")

    processed_files = []

    if has_files:
        for uploaded in uploaded_files:
            if not uploaded or not uploaded.filename: continue
            ext = os.path.splitext(uploaded.filename)[1].lower()

            mime_type = MIME_MAP.get(ext)
            if not mime_type:
                mime_type, _ = mimetypes.guess_type(uploaded.filename)
                if not mime_type:
                    mime_type = "text/plain"

            file_bytes = uploaded.read()
            file_name = uploaded.filename

            # If DOCX, convert to TXT string before processing
            if mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
                try:
                    doc = docx.Document(io.BytesIO(file_bytes))
                    text_blocks = []
                    for para in doc.paragraphs:
                        if para.text.strip(): text_blocks.append(para.text)
                    for table in doc.tables:
                        for row in table.rows:
                            row_data = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                            if row_data: text_blocks.append(" | ".join(row_data))
                    file_bytes = "\n".join(text_blocks).encode('utf-8')
                    mime_type = "text/plain"
                    file_name += ".txt"
                except Exception as e:
                    def bad_docx():
                        yield f"data: ❌ Failed to parse DOCX {file_name}: {str(e)}\n\n"
                        yield "event: done\ndata: error\n\n"
                    return Response(stream_with_context(bad_docx()), mimetype="text/event-stream")

            processed_files.append({
                "name": file_name,
                "bytes": file_bytes,
                "mime_type": mime_type,
                "is_pdf": (mime_type == "application/pdf")
            })

    def generate_stream():
        try:
            yield f"data: 🚀 Provider: Free LLM API | Model: {model_name}\n\n"

            system_prompt = TABLE_MCQ_PROMPT if prompt_type == "table" else MCQ_EXTRACTOR_SYSTEM_PROMPT

            collected = []

            # If we have raw text, use that
            if raw_text:
                for chunk in extract_from_text(
                    text=raw_text,
                    model_name=model_name,
                    system_prompt=system_prompt,
                    custom_instruction=custom_instruction,
                    stream=True,
                    base_url=custom_base_url,
                    api_key=custom_api_key
                ):
                    collected.append(chunk)
                    safe = chunk.replace("\n", "\ndata: ")
                    yield f"data: {safe}\n\n"

            # If we have files, process them (currently just first file for simplicity)
            elif processed_files:
                p_file = processed_files[0]
                yield f"data: 📄 Processing {p_file['name']}...\n\n"

                # Note: Currently free_llm.py extract_from_pdf extracts text itself
                for chunk in extract_from_pdf(
                    pdf_bytes=p_file['bytes'],
                    model_name=model_name,
                    system_prompt=system_prompt,
                    custom_instruction=custom_instruction,
                    with_images=with_images,
                    stream=True,
                    base_url=custom_base_url,
                    api_key=custom_api_key
                ):
                    collected.append(chunk)
                    safe = chunk.replace("\n", "\ndata: ")
                    yield f"data: {safe}\n\n"

            full_result = "".join(collected)

            # Save complete output
            out_path = _output_path()
            with open(out_path, "w", encoding="utf-8") as f:
                f.write(full_result)

            yield f"data: 💾 Output saved ({len(full_result)} chars)\n\n"
            yield f"data: SESSION_ID:{session_id}\n\n"
            yield "event: done\ndata: ok\n\n"

        except Exception as e:
            yield f"data: ❌ Extraction error: {str(e)}\n\n"
            yield "event: done\ndata: error\n\n"

    return Response(
        stream_with_context(generate_stream()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )

@ai_bp.route("/api/output")
def api_output():
    """Return the saved AI output as clean JSON — no SSE corruption."""
    out_path = _output_path()
    if not os.path.exists(out_path):
        return jsonify({"error": "No output yet"}), 404
    with open(out_path, "r", encoding="utf-8") as f:
        text = f.read()
    return jsonify({"text": text, "chars": len(text)})

@ai_bp.route("/api/nvidia-models")
def api_nvidia_models():
    """Return available official Gemini models."""
    from extractor.free_llm import FREE_LLM_API_KEY
    models = [
        {"id": "gemini-2.5-flash", "label": "Gemini 2.5 Flash (Recommended)", "vision": True},
        {"id": "gemini-2.5-flash-lite", "label": "Gemini 2.5 Flash-Lite (Fast)", "vision": True},
        {"id": "gemini-2.5-pro", "label": "Gemini 2.5 Pro (Complex PDFs)", "vision": True},
    ]
    return jsonify({
        "models": models,
        "keys_configured": 1 if FREE_LLM_API_KEY else 0,
        "default": "gemini-2.5-flash",
    })


@ai_bp.route("/api/status", methods=["POST"])
def api_status():
    """Check Gemini API connectivity using a minimal request."""
    model_name = request.form.get("model", "gemini-2.5-flash")
    custom_key = request.form.get("api_key", "").strip()
    custom_base_url = request.form.get("base_url", "").strip()

    try:
        from extractor.free_llm import _call_free_llm_api, FREE_LLM_API_KEY, FREE_LLM_API_BASE_URL

        effective_base_url = custom_base_url if custom_base_url else FREE_LLM_API_BASE_URL
        effective_key = custom_key if custom_key else FREE_LLM_API_KEY

        list(_call_free_llm_api(
            contents=[{"role": "user", "parts": [{"text": "hello"}]}],
            model_name=model_name,
            system_instruction="You are a helpful assistant.",
            stream=False,
            temperature=0.0,
            base_url=effective_base_url,
            api_key=effective_key,
        ))

        return jsonify({
            "status": "connected",
            "message": f"✅ Connected to Gemini API | Model: {model_name}",
            "model": model_name,
            "custom_key": bool(custom_key),
            "custom_base_url": bool(custom_base_url),
            "pool_keys": 1 if effective_key else 0,
        })
    except requests.exceptions.ConnectionError:
        return jsonify({
            "status": "error",
            "message": "❌ Could not reach Gemini API server.",
            "custom_key": bool(custom_key),
            "custom_base_url": bool(custom_base_url),
            "pool_keys": 0,
        })
    except requests.exceptions.Timeout:
        return jsonify({
            "status": "error",
            "message": "❌ Gemini API request timed out.",
            "custom_key": bool(custom_key),
            "custom_base_url": bool(custom_base_url),
            "pool_keys": 0,
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"❌ API check failed: {str(e)}",
            "custom_key": bool(custom_key),
            "custom_base_url": bool(custom_base_url),
            "pool_keys": 0,
        })

@ai_bp.route("/download-output")
def download_output():
    """Download the AI output as a .txt file."""
    out_path = _output_path()
    if not os.path.exists(out_path):
        return jsonify({"error": "No output file"}), 404
    return send_file(
        out_path,
        as_attachment=True,
        download_name="ai_mcq_output.txt",
        mimetype="text/plain; charset=utf-8",
    )

@ai_bp.route("/api/generate_topic", methods=["POST"])
def api_generate_topic():
    """Generate MCQs from a topic using the Free LLM API."""
    model_name = request.form.get("model", "Gemini 2.5 Flash")
    prompt_type = request.form.get("prompt_type", "table")
    topic = request.form.get("topic", "").strip()
    num_questions = request.form.get("num_questions", "10").strip()
    custom_instruction = request.form.get("custom_instruction", "").strip()
    custom_base_url = request.form.get("base_url", "").strip() # New
    custom_api_key = request.form.get("api_key", "").strip() # New

    if not topic:
        def no_topic():
            yield "data: ❌ No topic provided.\n\n"
            yield "event: done\ndata: error\n\n"
        return Response(stream_with_context(no_topic()), mimetype="text/event-stream")

    try:
        n_q = int(num_questions)
    except ValueError:
        n_q = 10

    def generate_stream():
        try:
            yield f"data: 💡 Topic: {topic} (Generating {n_q} questions)...\n\n"
            yield f"data: 🤖 Calling model: {model_name}\n\n"

            system_prompt = TABLE_MCQ_PROMPT if prompt_type == "table" else MCQ_EXTRACTOR_SYSTEM_PROMPT

            collected = []
            for chunk in generate_topic_mcqs(
                topic=topic,
                num_questions=n_q,
                model_name=model_name,
                system_prompt=system_prompt,
                custom_instruction=custom_instruction,
                stream=True,
                base_url=custom_base_url,
                api_key=custom_api_key
            ):
                collected.append(chunk)
                safe = chunk.replace("\n", "\ndata: ")
                yield f"data: {safe}\n\n"

            full_result = "".join(collected)
            out_path = _output_path()
            with open(out_path, "w", encoding="utf-8") as f:
                f.write(full_result)

            yield f"data: 💾 Output saved ({len(full_result)} chars)\n\n"
            yield "event: done\ndata: ok\n\n"

        except Exception as e:
            yield f"data: ❌ Generation error: {str(e)}\n\n"
            yield "event: done\ndata: error\n\n"

