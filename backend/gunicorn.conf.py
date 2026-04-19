import multiprocessing

bind = "0.0.0.0:8000"   # Azure requires this
wsgi_app = "app.main:app"
workers = min(multiprocessing.cpu_count() + 1, 4)
worker_class = "uvicorn.workers.UvicornWorker"

max_requests = 1000
max_requests_jitter = 50
timeout = 120
loglevel = "info"
accesslog = "-"
errorlog = "-"
