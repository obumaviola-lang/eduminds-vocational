import os

_port = os.environ.get("PORT", "8080")
bind = f"0.0.0.0:{_port}"
wsgi_app = "app.main:app"
workers = 1
worker_class = "uvicorn.workers.UvicornWorker"

max_requests = 1000
max_requests_jitter = 50
timeout = 120
loglevel = "info"
accesslog = "-"
errorlog = "-"
