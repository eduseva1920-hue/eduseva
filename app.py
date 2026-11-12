import hmac
import os
import shutil
import time
from urllib.parse import urlparse

from dotenv import load_dotenv
from flask import Flask, jsonify, redirect, render_template, request, session, url_for
from werkzeug.middleware.proxy_fix import ProxyFix

load_dotenv()

if os.environ.get("FLASK_ENV") == "development" or os.environ.get("ALLOW_INSECURE_OAUTH") == "1":
    os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


def _is_safe_redirect(target: str) -> bool:
    if not target or not target.startswith("/") or target.startswith("//"):
        return False
    parsed = urlparse(target)
    return not parsed.scheme and not parsed.netloc


def create_app():
    app = Flask(
        __name__,
        template_folder=os.path.join(BASE_DIR, "templates"),
        static_folder=os.path.join(BASE_DIR, "static"),
    )
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)

    secret = os.environ.get("FLASK_SECRET_KEY") or os.environ.get("SECRET_KEY")
    if not secret:
        app.logger.warning("FLASK_SECRET_KEY is not set; using ephemeral key (sessions reset on restart).")
        secret = os.urandom(32).hex()
    app.secret_key = secret

    is_prod = bool(os.environ.get("RAILWAY_ENVIRONMENT") or os.environ.get("COOKIE_SECURE", "").lower() == "true")
    app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024  # 50 MB upload limit
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["SESSION_COOKIE_SECURE"] = is_prod

    # ── Persistent Storage & Asset Directories ─────────────────
    data_dir = os.path.abspath(os.environ.get("EDUSEVA_DATA_DIR", os.path.join(BASE_DIR, "data")))
    temp_upload_dir = os.path.join(data_dir, "temp_uploads")
    word_tpl_dir = os.path.join(BASE_DIR, "assets", "word_template")
    sm_dir = os.path.join(BASE_DIR, "assets", "study_material")
    tracker_html = os.path.join(BASE_DIR, "assets", "money_tracker.html")

    for d in (data_dir, temp_upload_dir, word_tpl_dir, sm_dir):
        os.makedirs(d, exist_ok=True)

    app.config["DATA_DIR"] = data_dir
    app.config["TEMP_UPLOAD_DIR"] = temp_upload_dir
    app.config["WORD_TEMPLATE_DIR"] = word_tpl_dir
    app.config["STUDY_MATERIAL_DIR"] = sm_dir
    app.config["TRACKER_HTML"] = tracker_html
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{os.path.join(data_dir, 'eduseva.db')}"

    # ── Single-User Password Protection ────────────────────────
    @app.before_request
    def require_auth():
        path = request.path
        if path == "/health" or path == "/login" or path.startswith("/static/"):
            return None

        app_password = os.environ.get("APP_PASSWORD", "")
        if not app_password:
            if os.environ.get("FLASK_ENV") == "development":
                return None
            return jsonify({"error": "APP_PASSWORD is not configured on the server."}), 503

        if session.get("authenticated") is True:
            return None

        wants_json = (
            "/api/" in path
            or request.is_json
            or "application/json" in request.headers.get("Accept", "")
            or request.method != "GET"
        )
        if wants_json:
            return jsonify({"error": "Authentication required"}), 401
        return redirect(url_for("login", next=request.full_path.rstrip("?")))

    @app.route("/health")
    def health():
        return jsonify({"status": "ok"}), 200

    @app.route("/login", methods=["GET", "POST"])
    def login():
        app_password = os.environ.get("APP_PASSWORD", "")
        if not app_password and os.environ.get("FLASK_ENV") == "development":
            return redirect(url_for("home"))

        error = None
        next_url = request.args.get("next") or request.form.get("next") or "/"
        if not _is_safe_redirect(next_url):
            next_url = "/"

        if request.method == "POST":
            password = request.form.get("password", "")
            if app_password and hmac.compare_digest(password, app_password):
                session["authenticated"] = True
                return redirect(next_url)
            error = "Invalid password."

        return render_template("login.html", error=error, next_url=next_url)

    @app.route("/logout", methods=["GET", "POST"])
    def logout():
        session.pop("authenticated", None)
        return redirect(url_for("login"))

    # ── Database (SQLAlchemy + SQLite) ─────────────────────────
    from models import init_db
    init_db(app)

    # ── Register Kept Blueprints (5 Modules) ───────────────────
    from blueprints.table_to_mcq import mcq_bp
    from blueprints.eduseva_ai import ai_bp
    from blueprints.telegram_bot import telegram_bot_bp
    from blueprints.money_tracker import tracker_bp
    from blueprints.google_drive import drive_bp
    from blueprints.study_material import study_material_bp
    from blueprints.batch_processor import batch_bp

    app.register_blueprint(mcq_bp, url_prefix="/mcq")
    app.register_blueprint(ai_bp, url_prefix="/ai")
    app.register_blueprint(telegram_bot_bp, url_prefix="/telegram")
    app.register_blueprint(tracker_bp, url_prefix="/tracker")
    app.register_blueprint(drive_bp, url_prefix="/tracker/drive")
    app.register_blueprint(study_material_bp, url_prefix="/study-material")
    app.register_blueprint(batch_bp, url_prefix="/batch")

    # ── Dashboard Home ─────────────────────────────────────────
    @app.route("/")
    def home():
        return render_template("dashboard.html", active_page="home")

    def startup_cleanup():
        """On app start: delete temp image folders/files older than 1 hour."""
        images_dir = os.path.join(temp_upload_dir, "images")
        if not os.path.exists(images_dir):
            return
        now = time.time()
        one_hour = 3600
        for item in os.listdir(images_dir):
            item_path = os.path.join(images_dir, item)
            try:
                if now - os.path.getmtime(item_path) > one_hour:
                    if os.path.isdir(item_path):
                        shutil.rmtree(item_path, ignore_errors=True)
                    else:
                        os.remove(item_path)
            except Exception as e:
                app.logger.warning("[EduSeva Startup] Cleanup error for %s: %s", item, e)

    startup_cleanup()

    # ── Telegram Scheduler (APScheduler) ───────────────────────
    try:
        from services.scheduler_service import init_scheduler
        init_scheduler(app)
    except Exception as e:
        app.logger.warning("[EduSeva] Scheduler init warning: %s", e)

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
