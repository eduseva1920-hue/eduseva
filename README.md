# EduSeva Personal (Cloud Edition)

Trimmed, Linux/Railway-ready build containing 5 modules:
1. **Table to MCQ** (`/mcq/` + `/ai/`)
2. **Study Material Engine** (`/study-material/`)
3. **Money Tracker** (`/tracker/` + `/tracker/drive/`)
4. **Telegram MCQ Bot** (`/telegram/`)
5. **Batch PDF → JSON Processor** (`/batch/`)

## Railway Deployment Checklist
1. Push this folder to a **private** GitHub repository.
2. In Railway: **New Project → Deploy from GitHub repo**.
3. Attach a **Volume** mounted at `/data`.
4. Set Variables (see `.env.example`):
   - `APP_PASSWORD`
   - `FLASK_SECRET_KEY`
   - `EDUSEVA_DATA_DIR=/data`
   - `GEMINI_API_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `GOOGLE_OAUTH_CLIENT_JSON` *(optional — add `https://<your-domain>/tracker/drive/callback` in Google Cloud Console)*
5. Keep Gunicorn at `--workers 1 --threads 4` (configured in `Procfile` and `railway.json`) so APScheduler and batch job state stay single-instance.
