"""
models — SQLAlchemy ORM package for EduSeva Dashboard
======================================================
Introduces SQLAlchemy + SQLite for the first time in this project.
All model modules import ``db`` from here to avoid circular imports.

Usage in ``app.py``::

    from models import db, init_db
    init_db(app)          # binds SQLAlchemy to the Flask app
"""

from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def init_db(app):
    """
    Bind the shared SQLAlchemy instance to the Flask application and
    create all tables that don't yet exist.

    Call this inside ``create_app()`` **after** the app config is set::

        init_db(app)

    Parameters
    ----------
    app : flask.Flask
        The configured Flask application instance.

    What this function does
    -----------------------
    1. Sets ``SQLALCHEMY_DATABASE_URI`` to an SQLite file inside the
       Flask ``instance/`` folder (created automatically).
    2. Disables ``SQLALCHEMY_TRACK_MODIFICATIONS`` to avoid overhead.
    3. Imports **all** model classes so that ``db.create_all()`` can
       discover them.
    4. Enables SQLite WAL journal mode for better concurrent reads.
    """
    import os

    # ── Database path — prefer EDUSEVA_DATA_DIR / app config ──
    data_dir = app.config.get("DATA_DIR") or os.path.abspath(
        os.environ.get("EDUSEVA_DATA_DIR", os.path.join(app.root_path, "data"))
    )
    os.makedirs(data_dir, exist_ok=True)

    db_path = os.path.join(data_dir, "eduseva.db")

    if "SQLALCHEMY_DATABASE_URI" not in app.config:
        app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_path}"

    app.config.setdefault("SQLALCHEMY_TRACK_MODIFICATIONS", False)

    db.init_app(app)

    # ── Import every model so SQLAlchemy sees them ─────────────
    from models.telegram_config import TelegramBotConfig       # noqa: F401
    from models.telegram_target import TelegramTarget           # noqa: F401
    from models.scheduler_settings import SchedulerSettings     # noqa: F401
    from models.mcq_batch import MCQImportBatch                 # noqa: F401
    from models.mcq_question import MCQQuestion                 # noqa: F401
    from models.mcq_post_queue import MCQPostQueue              # noqa: F401
    from models.telegram_post_log import TelegramPostLog        # noqa: F401

    with app.app_context():
        db.create_all()

        # Enable WAL mode for SQLite — allows concurrent readers
        try:
            with db.engine.connect() as conn:
                conn.execute(db.text("PRAGMA journal_mode=WAL"))
                conn.commit()
        except Exception as e:
            app.logger.warning(
                "[Models] Could not enable WAL mode: %s", e
            )

    app.logger.info("[Models] SQLAlchemy initialised — tables ready.")
