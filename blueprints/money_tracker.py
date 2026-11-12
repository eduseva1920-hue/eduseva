"""
Money Tracker Blueprint
=========================
Serves the standalone Money Tracker HTML app.
The tracker runs entirely client-side (localStorage + Charts),
so this blueprint simply serves the page within the dashboard layout.
"""

import os
from flask import Blueprint, render_template, current_app, send_file

tracker_bp = Blueprint("tracker", __name__)


@tracker_bp.route("/")
def index():
    return render_template("money_tracker.html", active_page="tracker")


@tracker_bp.route("/standalone")
def standalone():
    """Serve the original standalone HTML file (for iframe embedding)."""
    html_path = current_app.config["TRACKER_HTML"]
    if os.path.exists(html_path):
        return send_file(html_path, mimetype="text/html")
    return "Money Tracker file not found", 404
