import sys
import os

sys.path.insert(0, "/var/www/eduminds-vocational")
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

for r in app.routes:
    path = getattr(r, "path", None)
    methods = getattr(r, "methods", None)
    if path and ("admin" in path or "upload" in path or "video" in path or "tracks" in path):
        print(f"{list(methods) if methods else ''} {path}")
