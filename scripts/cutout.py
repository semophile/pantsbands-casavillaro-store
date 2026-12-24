"""Garment masks from the open IS-Net model, so any backdrop works unattended."""

from __future__ import annotations

import hashlib
import os
import threading
from pathlib import Path

import requests
from PIL import Image

MODEL_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx"
MODEL_SHA256 = "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a"
MODEL_PATH = Path(os.environ.get("CUTOUT_MODEL", Path.home() / ".cache" / "cutout" / "isnet.onnx"))

_lock = threading.Lock()
_session = None


def _load():
    global _session
    if _session is None:
        import onnxruntime as ort

        if not MODEL_PATH.exists():
            MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
            tmp = MODEL_PATH.with_suffix(".part")
            digest = hashlib.sha256()
            with requests.get(MODEL_URL, stream=True, timeout=60) as r, open(tmp, "wb") as f:
                r.raise_for_status()
                for chunk in r.iter_content(1 << 20):
                    digest.update(chunk)
                    f.write(chunk)
            if digest.hexdigest() != MODEL_SHA256:
                tmp.unlink()
                raise RuntimeError("cutout model checksum mismatch")
            tmp.replace(MODEL_PATH)
        _session = ort.InferenceSession(str(MODEL_PATH), providers=["CPUExecutionProvider"])
    return _session


def subject_mask(im: Image.Image) -> Image.Image:
    """Soft mask (L) of the main subject, same size as the photo."""
    import numpy as np

    with _lock:
        session = _load()
        x = np.asarray(im.convert("RGB").resize((1024, 1024), Image.Resampling.LANCZOS), dtype=np.float32)
        x = (x / max(float(x.max()), 1e-6) - 0.5).transpose(2, 0, 1)[None]
        y = session.run(None, {session.get_inputs()[0].name: x})[0][0, 0]
    y = (y - y.min()) / max(float(y.max() - y.min()), 1e-6)
    return Image.fromarray((y * 255).astype("uint8"), "L").resize(im.size, Image.Resampling.LANCZOS)
