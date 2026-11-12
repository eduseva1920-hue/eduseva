"""
services.scheduler_service — APScheduler Daily Posting Job
============================================================
Manages a ``BackgroundScheduler`` that runs the Telegram posting job
at a configurable time.  Reads/writes ``SchedulerSettings`` from the
database and implements lock recovery for crash-safe operation.

Single-instance assumption
--------------------------
This scheduler runs in the same process as Flask.  If you deploy
multiple workers (e.g. gunicorn with ``--workers 2``), only *one*
worker should initialise the scheduler.  The ``lock_token`` protocol
on ``MCQPostQueue`` prevents double-posting even if two workers
accidentally both run.
"""

from __future__ import annotations

import logging
import threading
import uuid
from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.background import BackgroundScheduler

log = logging.getLogger("eduseva.telegram")

# ── Module-level scheduler ref ─────────────────────────────────────
_scheduler: BackgroundScheduler | None = None
_LOCK_TTL_MINUTES = 5
_MAX_RETRIES = 3
_JOB_ID = "telegram_daily_post"


# ═══════════════════════════════════════════════════════════════════
#  PUBLIC API
# ═══════════════════════════════════════════════════════════════════

def init_scheduler(app):
    """Initialise APScheduler and register the daily posting job.

    Call this inside ``create_app()`` after ``init_db(app)``.
    """
    global _scheduler

    if _scheduler is not None:
        log.info("[Scheduler] Already initialised — skipping.")
        return

    _scheduler = BackgroundScheduler(daemon=True)

    with app.app_context():
        from models import db
        from models.scheduler_settings import SchedulerSettings
        from models.telegram_config import TelegramBotConfig

        # Ensure a default bot config + scheduler settings row exists
        config = TelegramBotConfig.query.filter_by(is_active=True).first()
        if not config:
            config = TelegramBotConfig(bot_name="EduSeva Bot")
            db.session.add(config)
            db.session.commit()

        settings = SchedulerSettings.query.filter_by(bot_config_id=config.id).first()
        if not settings:
            settings = SchedulerSettings(bot_config_id=config.id)
            db.session.add(settings)
            db.session.commit()

        # Recover any stale locks from previous crash
        recovered = recover_stale_locks(app)
        if recovered:
            log.info("[Scheduler] Recovered %d stale locks on startup.", recovered)

        # Schedule the job if enabled
        if settings.is_enabled:
            _add_job(app, settings)

    _scheduler.start()
    app.extensions["telegram_scheduler"] = _scheduler
    log.info("[Scheduler] APScheduler started.")


def update_schedule(app, hour: int, minute: int, questions_per_day: int, enabled: bool) -> dict:
    """Update scheduler settings and reschedule the job."""
    with app.app_context():
        from models import db
        from models.scheduler_settings import SchedulerSettings
        from models.telegram_config import TelegramBotConfig

        config = TelegramBotConfig.query.filter_by(is_active=True).first()
        if not config:
            return {"error": "No bot configuration found"}

        settings = SchedulerSettings.query.filter_by(bot_config_id=config.id).first()
        if not settings:
            settings = SchedulerSettings(bot_config_id=config.id)
            db.session.add(settings)

        settings.posting_time = f"{hour:02d}:{minute:02d}"
        settings.questions_per_day = max(1, min(50, questions_per_day))
        settings.is_enabled = enabled
        db.session.commit()

        # Reschedule
        if _scheduler:
            if _scheduler.get_job(_JOB_ID):
                _scheduler.remove_job(_JOB_ID)

            if enabled:
                _add_job(app, settings)

        return settings.to_dict()


def get_scheduler_status(app) -> dict:
    """Return current scheduler state for the API."""
    with app.app_context():
        from models.scheduler_settings import SchedulerSettings
        from models.telegram_config import TelegramBotConfig

        config = TelegramBotConfig.query.filter_by(is_active=True).first()
        settings = None
        if config:
            settings = SchedulerSettings.query.filter_by(bot_config_id=config.id).first()

        next_run = None
        is_running = _scheduler is not None and _scheduler.running

        if _scheduler and _scheduler.get_job(_JOB_ID):
            job = _scheduler.get_job(_JOB_ID)
            if job and job.next_run_time:
                next_run = job.next_run_time.isoformat()

        return {
            "is_running": is_running,
            "is_enabled": settings.is_enabled if settings else False,
            "next_run": next_run,
            "last_run": settings.last_run_at.isoformat() if settings and settings.last_run_at else None,
            "settings": settings.to_dict() if settings else None,
        }


def trigger_manual_run(app) -> dict:
    """Run the posting job once in a background thread."""
    t = threading.Thread(target=run_posting_job, args=(app,), daemon=True)
    t.start()
    return {"triggered": True, "message": "Manual posting job started"}


def recover_stale_locks(app) -> int:
    """Reset queue entries stuck in 'sending' beyond the lock TTL.

    Returns the number of recovered entries.
    """
    with app.app_context():
        from models import db
        from models.mcq_post_queue import MCQPostQueue

        now = datetime.now(timezone.utc)
        cutoff = now - timedelta(minutes=_LOCK_TTL_MINUTES)

        stale = MCQPostQueue.query.filter(
            MCQPostQueue.status == "sending",
            MCQPostQueue.locked_at < cutoff,
        ).all()

        recovered = 0
        for entry in stale:
            entry.retry_count += 1
            entry.lock_token = None
            entry.locked_at = None
            entry.lock_expires_at = None
            if entry.retry_count >= _MAX_RETRIES:
                entry.status = "failed"
                entry.failure_reason = "Stale lock recovered — max retries exceeded"
            else:
                entry.status = "retry_pending"
                entry.next_retry_at = now + timedelta(seconds=5 * (6 ** (entry.retry_count - 1)))
            recovered += 1

        if recovered:
            db.session.commit()

        return recovered


def run_posting_job(app):
    """The main posting job — picks queued MCQs, posts them, logs results.

    This is called by APScheduler or manually via ``trigger_manual_run``.
    """
    import time as _time

    with app.app_context():
        from models import db
        from models.mcq_post_queue import MCQPostQueue
        from models.mcq_question import MCQQuestion
        from models.telegram_post_log import TelegramPostLog
        from models.telegram_target import TelegramTarget
        from models.scheduler_settings import SchedulerSettings
        from models.telegram_config import TelegramBotConfig
        from services.telegram_service import send_quiz_poll, get_bot_token

        # Recover stale locks first
        recover_stale_locks(app)

        # Get settings
        config = TelegramBotConfig.query.filter_by(is_active=True).first()
        if not config:
            log.warning("[Scheduler] No active bot config — skipping run.")
            return

        settings = SchedulerSettings.query.filter_by(bot_config_id=config.id).first()
        limit = settings.questions_per_day if settings else 5

        bot_token = get_bot_token(config.bot_token_env_key)
        if not bot_token:
            log.error("[Scheduler] Bot token env var '%s' not set — skipping run.", config.bot_token_env_key)
            return

        now = datetime.now(timezone.utc)

        # Query candidates
        candidates = MCQPostQueue.query.filter(
            MCQPostQueue.status.in_(["pending", "retry_pending", "scheduled"]),
            db.or_(
                MCQPostQueue.scheduled_for.is_(None),
                MCQPostQueue.scheduled_for <= now,
            ),
            db.or_(
                MCQPostQueue.next_retry_at.is_(None),
                MCQPostQueue.next_retry_at <= now,
            ),
        ).order_by(
            MCQPostQueue.priority.desc(),
            MCQPostQueue.created_at.asc(),
        ).limit(limit).all()

        sent_count = 0
        fail_count = 0
        token = str(uuid.uuid4())

        for entry in candidates:
            # Acquire lock
            if not entry.acquire_lock(token, _LOCK_TTL_MINUTES):
                continue

            db.session.commit()

            # Load related data
            question = MCQQuestion.query.get(entry.question_id)
            target = TelegramTarget.query.get(entry.target_id)

            if not question or not target:
                entry.status = "failed"
                entry.failure_reason = "Question or target not found"
                entry.release_lock()
                db.session.commit()
                fail_count += 1
                continue

            # Send poll
            options = [question.option_a, question.option_b,
                       question.option_c, question.option_d]

            result = send_quiz_poll(
                chat_id=target.chat_id,
                question=question.question_text,
                options=options,
                correct_option_id=question.correct_option_id,
                bot_token=bot_token,
            )

            # Create log
            log_entry = TelegramPostLog(
                queue_id=entry.id,
                question_id=entry.question_id,
                target_id=entry.target_id,
                status="success" if result["ok"] else "failed",
                telegram_message_id=result.get("message_id"),
                telegram_poll_id=result.get("poll_id"),
                error_message=result.get("error"),
                http_status_code=result.get("http_status"),
                raw_response=result.get("raw_response"),
            )
            db.session.add(log_entry)

            if result["ok"]:
                entry.status = "sent"
                entry.sent_at = datetime.now(timezone.utc)
                entry.release_lock()
                sent_count += 1
                log.info("[Scheduler] Posted Q#%d to %s", question.id, target.chat_id)
            else:
                entry.retry_count += 1
                if entry.retry_count >= _MAX_RETRIES:
                    entry.status = "failed"
                    entry.failure_reason = result.get("error", "Unknown")
                else:
                    entry.status = "retry_pending"
                    backoff = 5 * (6 ** (entry.retry_count - 1))
                    entry.next_retry_at = datetime.now(timezone.utc) + timedelta(seconds=backoff)

                    # Handle 429 rate limiting
                    retry_after = result.get("retry_after")
                    if retry_after:
                        entry.next_retry_at = datetime.now(timezone.utc) + timedelta(seconds=int(retry_after))

                entry.failure_reason = result.get("error", "Unknown")
                entry.release_lock()
                fail_count += 1
                log.warning("[Scheduler] Failed Q#%d: %s", question.id, result.get("error"))

            db.session.commit()

            # Rate limit: 1 second between sends
            _time.sleep(1)

        # Update scheduler metadata
        if settings:
            settings.last_run_at = datetime.now(timezone.utc)
            db.session.commit()

        log.info(
            "[Scheduler] Job complete: %d sent, %d failed, %d candidates.",
            sent_count, fail_count, len(candidates),
        )


# ═══════════════════════════════════════════════════════════════════
#  INTERNAL HELPERS
# ═══════════════════════════════════════════════════════════════════

def _add_job(app, settings):
    """Add the daily cron job to the scheduler."""
    try:
        parts = settings.posting_time.split(":")
        hour = int(parts[0])
        minute = int(parts[1]) if len(parts) > 1 else 0
    except (ValueError, IndexError):
        hour, minute = 9, 0

    _scheduler.add_job(
        func=run_posting_job,
        trigger="cron",
        args=[app],
        id=_JOB_ID,
        hour=hour,
        minute=minute,
        timezone=settings.timezone or "Asia/Kolkata",
        replace_existing=True,
        misfire_grace_time=3600,
    )
    log.info("[Scheduler] Job scheduled at %02d:%02d %s", hour, minute, settings.timezone)
