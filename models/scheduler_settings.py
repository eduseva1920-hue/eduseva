"""
models.scheduler_settings — APScheduler Persistent Settings
=============================================================
One-to-one relationship with ``TelegramBotConfig``.  Stores the
posting schedule parameters that APScheduler reads on startup and
whenever the user changes settings via the dashboard.
"""

from datetime import datetime
from datetime import timezone as dt_tz

from models import db


class SchedulerSettings(db.Model):
    """Persistent scheduler configuration for a bot instance."""

    __tablename__ = "scheduler_settings"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    bot_config_id = db.Column(
        db.Integer,
        db.ForeignKey("telegram_bot_configs.id"),
        unique=True,
        nullable=False,
    )
    is_enabled = db.Column(db.Boolean, nullable=False, default=False)
    posting_time = db.Column(
        db.String(5), nullable=False, default="09:00"
    )  # HH:MM 24-hour
    timezone = db.Column(
        db.String(50), nullable=False, default="Asia/Kolkata"
    )
    questions_per_day = db.Column(db.Integer, nullable=False, default=5)
    last_run_at = db.Column(db.DateTime, nullable=True)
    next_run_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(dt_tz.utc)
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(dt_tz.utc),
        onupdate=lambda: datetime.now(dt_tz.utc),
    )

    # ── Relationships ──────────────────────────────────────────
    bot_config = db.relationship(
        "TelegramBotConfig", back_populates="scheduler_settings"
    )

    def to_dict(self):
        """Serialise to a plain dict suitable for JSON responses."""
        return {
            "id": self.id,
            "bot_config_id": self.bot_config_id,
            "is_enabled": self.is_enabled,
            "posting_time": self.posting_time,
            "timezone": self.timezone,
            "questions_per_day": self.questions_per_day,
            "last_run_at": (
                self.last_run_at.isoformat() if self.last_run_at else None
            ),
            "next_run_at": (
                self.next_run_at.isoformat() if self.next_run_at else None
            ),
            "created_at": (
                self.created_at.isoformat() if self.created_at else None
            ),
            "updated_at": (
                self.updated_at.isoformat() if self.updated_at else None
            ),
        }

    def __repr__(self):
        return (
            f"<SchedulerSettings id={self.id} "
            f"enabled={self.is_enabled} time={self.posting_time!r}>"
        )
