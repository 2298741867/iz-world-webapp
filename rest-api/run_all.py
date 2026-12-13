# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)
"""
Unified ASGI launcher for iZ.WorlD REST API + optional Gradio Coroutines UI.
Safely mounts ~/coroutines-app/app.py at /ui when both Gradio and the app exist;
otherwise serves the FastAPI REST API cleanly without crashing.
"""

from __future__ import annotations

import importlib.util
import os
import sys
from pathlib import Path


def _load_module(module_name: str, file_path: Path):
    spec = importlib.util.spec_from_file_location(module_name, file_path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not load {module_name} from {file_path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


_REST_API_DIR = Path(__file__).resolve().parent
_COROUTINES_DIR = Path(os.environ.get("COROUTINES_APP_DIR", str(Path.home() / "coroutines-app")))

fastapi_app = _load_module("rest_api_main", _REST_API_DIR / "main.py").app


def build_app():
    coroutines_entry = _COROUTINES_DIR / "app.py"
    if coroutines_entry.exists():
        try:
            import gradio as gr

            gradio_demo = _load_module("coroutines_gradio_app", coroutines_entry).demo
            return gr.mount_gradio_app(fastapi_app, gradio_demo, path="/ui")
        except ImportError:
            print("[rest-api] Gradio not installed; serving FastAPI without /ui mount.", flush=True)
        except Exception as exc:
            print(f"[rest-api] Could not mount Gradio /ui ({exc}); serving FastAPI only.", flush=True)
    return fastapi_app


app = build_app()


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("REST_API_HOST", "127.0.0.1")
    try:
        port = int(os.environ.get("REST_API_PORT", "8000"))
    except ValueError:
        port = 8000
    uvicorn.run(app, host=host, port=port)
