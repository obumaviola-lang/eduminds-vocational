#!/usr/bin/env bash
# ==============================================================================
# EduMinds Vocational Platform - Automated DigitalOcean Deployment Script
# Target Host: 67.205.146.185
# ==============================================================================

set -e

DROPLET_IP="${DROPLET_IP:-67.205.146.185}"
REMOTE_USER="${REMOTE_USER:-root}"
REMOTE_FRONTEND_DIR="${REMOTE_FRONTEND_DIR:-/var/www/eduminds}"
REMOTE_BACKEND_DIR="${REMOTE_BACKEND_DIR:-/var/www/eduminds-vocational}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
FRONTEND_DIR="$WORKSPACE_ROOT/frontend/web"
DIST_DIR="$FRONTEND_DIR/dist"

echo "========================================================="
echo "🚀 Deploying EduMinds to DigitalOcean Droplet ($DROPLET_IP)"
echo "========================================================="

# 1. Build the React Frontend
echo ""
echo "[1/5] Building React frontend via Vite..."
cd "$FRONTEND_DIR"
npm run build
echo "✓ Frontend built successfully!"

# 2. Upload Nginx configuration
echo ""
echo "[2/5] Updating Nginx configuration on Droplet..."
scp -o BatchMode=yes "$WORKSPACE_ROOT/nginx/eduminds.conf" "${REMOTE_USER}@${DROPLET_IP}:/etc/nginx/sites-available/eduminds"

# 3. Package and Deploy Frontend Static Assets
echo ""
echo "[3/5] Deploying compiled frontend bundle to $REMOTE_FRONTEND_DIR..."
FRONTEND_TAR="$WORKSPACE_ROOT/dist_bundle.tar.gz"
tar -czf "$FRONTEND_TAR" -C "$DIST_DIR" .
scp -o BatchMode=yes "$FRONTEND_TAR" "${REMOTE_USER}@${DROPLET_IP}:/tmp/dist_bundle.tar.gz"
rm -f "$FRONTEND_TAR"

ssh -o BatchMode=yes "${REMOTE_USER}@${DROPLET_IP}" "mkdir -p ${REMOTE_FRONTEND_DIR} && tar -xzf /tmp/dist_bundle.tar.gz -C ${REMOTE_FRONTEND_DIR} && rm -f /tmp/dist_bundle.tar.gz"
echo "✓ Frontend assets deployed!"

# 4. Package and Sync Backend API Code
echo ""
echo "[4/5] Syncing backend API code to $REMOTE_BACKEND_DIR..."
BACKEND_TAR="$WORKSPACE_ROOT/backend_bundle.tar.gz"
tar -czf "$BACKEND_TAR" -C "$WORKSPACE_ROOT" app scripts requirements.txt
scp -o BatchMode=yes "$BACKEND_TAR" "${REMOTE_USER}@${DROPLET_IP}:/tmp/backend_bundle.tar.gz"
rm -f "$BACKEND_TAR"

ssh -o BatchMode=yes "${REMOTE_USER}@${DROPLET_IP}" "mkdir -p ${REMOTE_BACKEND_DIR} && tar -xzf /tmp/backend_bundle.tar.gz -C ${REMOTE_BACKEND_DIR} && rm -f /tmp/backend_bundle.tar.gz"
echo "✓ Backend API code deployed!"

# 5. Configure Systemd, Nginx, and restart services on Droplet
echo ""
echo "[5/5] Reloading Nginx and restarting backend service on Droplet..."
ssh -o BatchMode=yes "${REMOTE_USER}@${DROPLET_IP}" "bash -s" << EOF
set -e

# Ensure SSL certificate exists
mkdir -p /etc/ssl/certs /etc/ssl/private
if [ ! -f "/etc/ssl/certs/eduminds.crt" ] || [ ! -f "/etc/ssl/private/eduminds.key" ]; then
    openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
      -keyout /etc/ssl/private/eduminds.key \
      -out /etc/ssl/certs/eduminds.crt \
      -subj "/C=NG/ST=Bayelsa/L=Yenagoa/O=EduMinds/OU=Engineering/CN=67.205.146.185" \
      -addext "subjectAltName = IP:67.205.146.185,IP:127.0.0.1,DNS:localhost"
    chmod 600 /etc/ssl/private/eduminds.key
    chmod 644 /etc/ssl/certs/eduminds.crt
fi

# Ensure UFW allows HTTP, HTTPS, and SSH
ufw allow 22/tcp >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw allow "Nginx Full" >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

# Ensure sites-enabled symlink
ln -sf /etc/nginx/sites-available/eduminds /etc/nginx/sites-enabled/eduminds
rm -f /etc/nginx/sites-enabled/default

# Test Nginx configuration
nginx -t

# Setup Python Virtual Environment if needed
cd "$REMOTE_BACKEND_DIR"
if [ ! -d ".venv" ]; then
    python3 -m venv .venv
fi
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q -r requirements.txt

# Ensure .env file exists with production configuration
if [ ! -f ".env" ]; then
    cat << 'ENV_EOF' > .env
ENVIRONMENT=production
PORT=8000
CORS_ORIGINS=http://67.205.146.185,https://67.205.146.185,http://67.205.146.185:8000,http://67.205.146.185:5173,https://eduminds.netlify.app,https://eduminds-vocational.netlify.app
ENV_EOF
fi

# Create systemd service for FastAPI
cat << 'EOF_SERVICE' > /etc/systemd/system/eduminds-backend.service
[Unit]
Description=EduMinds Vocational Platform FastAPI Backend
After=network.target postgresql.service

[Service]
Type=simple
User=root
WorkingDirectory=$REMOTE_BACKEND_DIR
Environment="PATH=$REMOTE_BACKEND_DIR/.venv/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
Environment="PYTHONPATH=$REMOTE_BACKEND_DIR"
EnvironmentFile=-$REMOTE_BACKEND_DIR/.env
ExecStart=$REMOTE_BACKEND_DIR/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF_SERVICE

systemctl daemon-reload
systemctl enable eduminds-backend
systemctl restart eduminds-backend
systemctl reload nginx

# Check service health
sleep 3
curl -s http://127.0.0.1:8000/health || true
EOF

echo ""
echo "========================================================="
echo "✅ Deployment Complete! EduMinds is live at:"
echo "   Web Frontend (HTTP):  http://$DROPLET_IP/"
echo "   Web Frontend (HTTPS): https://$DROPLET_IP/"
echo "   API Health:           http://$DROPLET_IP/health"
echo "   API Docs:             http://$DROPLET_IP/docs"
echo "========================================================="
