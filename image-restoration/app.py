"""
Image Restoration Web Application
Flask backend — handles upload, processing pipeline, and download.
"""
import os
import uuid
import json
import cv2
import numpy as np
from flask import Flask, render_template, request, jsonify, send_file, abort
from werkzeug.utils import secure_filename
from processors import restore_colors, remove_dust, remove_scratches, smart_recrop

# ── Configuration ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "static", "uploads")
RESULT_FOLDER = os.path.join(BASE_DIR, "static", "results")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "bmp", "tiff", "tif", "webp"}
MAX_CONTENT_LENGTH = 20 * 1024 * 1024  # 20 MB

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_CONTENT_LENGTH
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["RESULT_FOLDER"] = RESULT_FOLDER


# ── Helpers ───────────────────────────────────────────────────────────────────

def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def safe_path(folder: str, filename: str) -> str:
    """Return a safe absolute path inside folder."""
    return os.path.join(folder, secure_filename(filename))


def load_image(path: str) -> np.ndarray:
    img = cv2.imread(path)
    if img is None:
        raise ValueError(f"Cannot read image: {path}")
    return img


def save_image(img: np.ndarray, path: str) -> None:
    cv2.imwrite(path, img)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/upload", methods=["POST"])
def upload():
    """Upload an image and return its session ID."""
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "File type not allowed"}), 400

    session_id = str(uuid.uuid4())
    ext = file.filename.rsplit(".", 1)[1].lower()
    filename = f"{session_id}.{ext}"
    upload_path = safe_path(UPLOAD_FOLDER, filename)
    file.save(upload_path)

    return jsonify(
        {
            "session_id": session_id,
            "filename": filename,
            "preview_url": f"/static/uploads/{filename}",
        }
    )


@app.route("/process", methods=["POST"])
def process():
    """
    Run the selected restoration pipeline on the uploaded image.

    JSON body:
    {
        "session_id": "...",
        "filename": "...",
        "steps": {
            "color": {
                "enabled": true,
                "brightness": 1.0,
                "contrast": 1.2,
                "saturation": 1.4,
                "auto_white_balance": true,
                "clahe": true
            },
            "dust": {
                "enabled": true,
                "dust_size": 3,
                "sensitivity": 25
            },
            "scratch": {
                "enabled": true,
                "sensitivity": 30,
                "min_length": 40,
                "thickness": 3
            },
            "recrop": {
                "enabled": true,
                "auto_deskew": true,
                "remove_border": true,
                "manual_crop": null
            }
        }
    }
    """
    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "Invalid JSON"}), 400

    filename = data.get("filename", "")
    if not filename or not allowed_file(filename):
        return jsonify({"error": "Invalid filename"}), 400

    upload_path = safe_path(UPLOAD_FOLDER, filename)
    if not os.path.isfile(upload_path):
        return jsonify({"error": "File not found"}), 404

    try:
        img = load_image(upload_path)
        steps = data.get("steps", {})

        # 1. Dust removal (before color — avoids amplifying artefacts)
        dust_cfg = steps.get("dust", {})
        if dust_cfg.get("enabled", False):
            img = remove_dust(
                img,
                dust_size=int(dust_cfg.get("dust_size", 3)),
                sensitivity=int(dust_cfg.get("sensitivity", 25)),
            )

        # 2. Scratch removal
        scratch_cfg = steps.get("scratch", {})
        if scratch_cfg.get("enabled", False):
            img = remove_scratches(
                img,
                sensitivity=int(scratch_cfg.get("sensitivity", 30)),
                min_length=int(scratch_cfg.get("min_length", 40)),
                thickness=int(scratch_cfg.get("thickness", 3)),
            )

        # 3. Color restoration
        color_cfg = steps.get("color", {})
        if color_cfg.get("enabled", False):
            img = restore_colors(
                img,
                brightness=float(color_cfg.get("brightness", 1.0)),
                contrast=float(color_cfg.get("contrast", 1.2)),
                saturation=float(color_cfg.get("saturation", 1.4)),
                auto_white_balance=bool(color_cfg.get("auto_white_balance", True)),
                clahe=bool(color_cfg.get("clahe", True)),
            )

        # 4. Recrop / deskew
        recrop_cfg = steps.get("recrop", {})
        if recrop_cfg.get("enabled", False):
            img = smart_recrop(
                img,
                auto_deskew=bool(recrop_cfg.get("auto_deskew", True)),
                remove_border=bool(recrop_cfg.get("remove_border", True)),
                manual_crop=recrop_cfg.get("manual_crop") or None,
            )

        # Save result
        result_filename = f"result_{filename}"
        result_path = safe_path(RESULT_FOLDER, result_filename)
        save_image(img, result_path)

        return jsonify(
            {
                "result_url": f"/static/results/{result_filename}",
                "result_filename": result_filename,
            }
        )

    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/download/<filename>")
def download(filename: str):
    """Download a processed result image."""
    safe_name = secure_filename(filename)
    path = os.path.join(RESULT_FOLDER, safe_name)
    if not os.path.isfile(path):
        abort(404)
    return send_file(path, as_attachment=True, download_name=safe_name)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
