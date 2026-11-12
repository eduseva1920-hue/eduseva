"""
Google Drive Backup Blueprint
================================
Provides OAuth2 authentication with Google and backup/restore
of Money Tracker data to Google Drive as JSON files.

Routes:
  GET  /tracker/drive/auth       — Start OAuth flow
  GET  /tracker/drive/callback   — Handle OAuth callback
  GET  /tracker/drive/status     — Check auth status
  POST /tracker/drive/backup     — Upload JSON backup to Drive
  GET  /tracker/drive/list       — List backup files from Drive
  GET  /tracker/drive/restore/<id> — Download a backup file
  POST /tracker/drive/disconnect — Remove stored credentials
"""

import os
import json
import datetime

from flask import (
    Blueprint, request, redirect, url_for, session,
    jsonify, current_app
)

drive_bp = Blueprint("drive", __name__)

SCOPES = ["https://www.googleapis.com/auth/drive.file"]
EDUSEVA_FOLDER_NAME = "EduSeva_Backups"
TOKEN_SESSION_KEY = "google_drive_token"


# ═══════════════════════════════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════════════════════════════

def _get_credentials_path():
    """Path to the credentials.json file."""
    return os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "credentials.json"
    )


def _get_client_config():
    """Load Google OAuth client config from GOOGLE_OAUTH_CLIENT_JSON env var or credentials.json."""
    raw_json = os.environ.get("GOOGLE_OAUTH_CLIENT_JSON", "").strip()
    if raw_json:
        try:
            return json.loads(raw_json)
        except json.JSONDecodeError:
            current_app.logger.warning("[Drive] Invalid JSON in GOOGLE_OAUTH_CLIENT_JSON")
    creds_path = _get_credentials_path()
    if os.path.exists(creds_path):
        with open(creds_path, "r", encoding="utf-8") as f:
            return json.load(f)
    return None


def _get_flow():
    """Create an OAuth2 flow from env var JSON or credentials.json."""
    from google_auth_oauthlib.flow import Flow

    client_config = _get_client_config()
    if not client_config:
        return None

    flow = Flow.from_client_config(
        client_config,
        scopes=SCOPES,
        redirect_uri=url_for("drive.callback", _external=True),
    )
    return flow


def _get_drive_service():
    """Build an authorized Drive service from session token."""
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    token_data = session.get(TOKEN_SESSION_KEY)
    if not token_data:
        return None

    creds = Credentials(
        token=token_data["token"],
        refresh_token=token_data.get("refresh_token"),
        token_uri=token_data.get("token_uri"),
        client_id=token_data.get("client_id"),
        client_secret=token_data.get("client_secret"),
        scopes=SCOPES,
    )

    # Refresh if expired
    if creds.expired and creds.refresh_token:
        from google.auth.transport.requests import Request
        creds.refresh(Request())
        # Update session
        session[TOKEN_SESSION_KEY] = {
            "token": creds.token,
            "refresh_token": creds.refresh_token,
            "token_uri": creds.token_uri,
            "client_id": creds.client_id,
            "client_secret": creds.client_secret,
        }

    return build("drive", "v3", credentials=creds)


def _get_or_create_folder(service):
    """Get or create the EduSeva_Backups folder in Drive."""
    # Search for existing folder
    query = (
        f"name = '{EDUSEVA_FOLDER_NAME}' and "
        "mimeType = 'application/vnd.google-apps.folder' and "
        "trashed = false"
    )
    results = service.files().list(q=query, spaces="drive", fields="files(id, name)").execute()
    files = results.get("files", [])

    if files:
        return files[0]["id"]

    # Create folder
    file_metadata = {
        "name": EDUSEVA_FOLDER_NAME,
        "mimeType": "application/vnd.google-apps.folder",
    }
    folder = service.files().create(body=file_metadata, fields="id").execute()
    return folder["id"]


# ═══════════════════════════════════════════════════════════════
#  ROUTES
# ═══════════════════════════════════════════════════════════════

@drive_bp.route("/auth")
def auth():
    """Start the Google OAuth2 flow."""
    flow = _get_flow()
    if not flow:
        return jsonify({
            "error": "Google OAuth credentials not configured. Set GOOGLE_OAUTH_CLIENT_JSON env var."
        }), 400

    authorization_url, state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    session["google_oauth_state"] = state
    return redirect(authorization_url)


@drive_bp.route("/callback")
def callback():
    """Handle the OAuth2 callback from Google."""
    flow = _get_flow()
    if not flow:
        return "OAuth flow error", 500

    flow.fetch_token(authorization_response=request.url)
    creds = flow.credentials

    session[TOKEN_SESSION_KEY] = {
        "token": creds.token,
        "refresh_token": creds.refresh_token,
        "token_uri": creds.token_uri,
        "client_id": creds.client_id,
        "client_secret": creds.client_secret,
    }

    # Redirect back to the Money Tracker page
    return redirect("/tracker/")


@drive_bp.route("/status")
def status():
    """Check if the user is authenticated with Google Drive."""
    token_data = session.get(TOKEN_SESSION_KEY)
    creds_exists = _get_client_config() is not None

    return jsonify({
        "authenticated": token_data is not None,
        "credentials_configured": creds_exists,
    })


@drive_bp.route("/backup", methods=["POST"])
def backup():
    """Upload a JSON backup to Google Drive."""
    service = _get_drive_service()
    if not service:
        return jsonify({"error": "Not authenticated. Connect Google Drive first."}), 401

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    institute_name = data.get("institute", "Unknown")
    backup_data = data.get("data", {})

    try:
        folder_id = _get_or_create_folder(service)

        # Create filename with timestamp
        timestamp = datetime.datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        filename = f"EduSeva_{institute_name}_{timestamp}.json"

        from googleapiclient.http import MediaInMemoryUpload

        file_metadata = {
            "name": filename,
            "parents": [folder_id],
            "mimeType": "application/json",
        }

        media = MediaInMemoryUpload(
            json.dumps(backup_data, indent=2).encode("utf-8"),
            mimetype="application/json",
        )

        file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields="id, name, createdTime",
        ).execute()

        return jsonify({
            "success": True,
            "file_id": file["id"],
            "file_name": file["name"],
            "message": f"Backup saved to Google Drive: {filename}",
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@drive_bp.route("/list")
def list_backups():
    """List all EduSeva backup files from Google Drive."""
    service = _get_drive_service()
    if not service:
        return jsonify({"error": "Not authenticated"}), 401

    try:
        folder_id = _get_or_create_folder(service)

        query = (
            f"'{folder_id}' in parents and "
            "name contains 'EduSeva_' and "
            "mimeType = 'application/json' and "
            "trashed = false"
        )

        results = service.files().list(
            q=query,
            spaces="drive",
            fields="files(id, name, createdTime, size)",
            orderBy="createdTime desc",
            pageSize=50,
        ).execute()

        files = results.get("files", [])
        return jsonify({"files": files})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@drive_bp.route("/restore/<file_id>")
def restore(file_id):
    """Download a specific backup file from Google Drive."""
    service = _get_drive_service()
    if not service:
        return jsonify({"error": "Not authenticated"}), 401

    try:
        # Download file content
        from googleapiclient.http import MediaIoBaseDownload
        import io

        request_dl = service.files().get_media(fileId=file_id)
        buffer = io.BytesIO()
        downloader = MediaIoBaseDownload(buffer, request_dl)

        done = False
        while not done:
            _, done = downloader.next_chunk()

        buffer.seek(0)
        content = json.loads(buffer.read().decode("utf-8"))

        return jsonify({"success": True, "data": content})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@drive_bp.route("/disconnect", methods=["POST"])
def disconnect():
    """Remove stored Google credentials from session."""
    session.pop(TOKEN_SESSION_KEY, None)
    session.pop("google_oauth_state", None)
    return jsonify({"success": True, "message": "Disconnected from Google Drive"})
