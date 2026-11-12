"""
Study Material Engine Blueprint
=================================
Serves the Study Material Builder assets from the configured STUDY_MATERIAL_DIR.
"""

import os
from flask import Blueprint, current_app, render_template, send_from_directory

DEFAULT_SM_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "assets", "study_material")
)

study_material_bp = Blueprint("study_material", __name__)


@study_material_bp.route("/")
@study_material_bp.route("")
def study_material_home():
    """Serve the EduSeva shell page (study_material.html) which embeds the app inline."""
    return render_template("study_material.html", active_page="study_material")


@study_material_bp.route("/app/<path:filename>")
def sm_static(filename):
    """Serve app.js and static study material assets."""
    sm_dir = current_app.config.get("STUDY_MATERIAL_DIR", DEFAULT_SM_DIR)
    return send_from_directory(sm_dir, filename)
