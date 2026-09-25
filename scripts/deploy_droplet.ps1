# ==============================================================================
# EduMinds Vocational Platform - Automated DigitalOcean Deployment Script
# Target Host: 67.205.146.185
# ==============================================================================

param (
    [string]$DropletIp = "67.205.146.185",
    [string]$RemoteUser = "root",
    [string]$RemoteFrontendDir = "/var/www/eduminds",
    [string]$RemoteBackendDir = "/var/www/eduminds-vocational"
)

$ErrorActionPreference = "Stop"

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "Deploying EduMinds to DigitalOcean Droplet ($DropletIp)" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan

$WorkspaceRoot = (Get-Item $PSScriptRoot).Parent.FullName
$FrontendDir = Join-Path $WorkspaceRoot "frontend\web"
$DistDir = Join-Path $FrontendDir "dist"

# 1. Build the React Frontend
Write-Host "`n[1/5] Building React frontend via Vite..." -ForegroundColor Yellow
Push-Location $FrontendDir
try {
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend build failed with exit code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}
Write-Host "Frontend built successfully!" -ForegroundColor Green

# 2. Upload Nginx configuration to Droplet
Write-Host "`n[2/5] Updating Nginx configuration on Droplet..." -ForegroundColor Yellow
$NginxLocalPath = Join-Path $WorkspaceRoot "nginx\eduminds.conf"
scp -o BatchMode=yes $NginxLocalPath "${RemoteUser}@${DropletIp}:/etc/nginx/sites-available/eduminds"

# 3. Package and Deploy Frontend Static Assets
Write-Host "`n[3/5] Deploying compiled frontend bundle to ${RemoteFrontendDir}..." -ForegroundColor Yellow
$FrontendTar = Join-Path $WorkspaceRoot "dist_bundle.tar.gz"
tar -czf $FrontendTar -C $DistDir .
scp -o BatchMode=yes $FrontendTar "${RemoteUser}@${DropletIp}:/tmp/dist_bundle.tar.gz"
Remove-Item $FrontendTar -Force -ErrorAction SilentlyContinue

ssh -o BatchMode=yes "${RemoteUser}@${DropletIp}" "mkdir -p ${RemoteFrontendDir} && tar -xzf /tmp/dist_bundle.tar.gz -C ${RemoteFrontendDir} && rm -f /tmp/dist_bundle.tar.gz"
Write-Host "Frontend assets deployed!" -ForegroundColor Green

# 4. Package and Sync Backend API Code
Write-Host "`n[4/5] Syncing backend API code to ${RemoteBackendDir}..." -ForegroundColor Yellow
$BackendTar = Join-Path $WorkspaceRoot "backend_bundle.tar.gz"
tar -czf $BackendTar -C $WorkspaceRoot app scripts requirements.txt
scp -o BatchMode=yes $BackendTar "${RemoteUser}@${DropletIp}:/tmp/backend_bundle.tar.gz"
Remove-Item $BackendTar -Force -ErrorAction SilentlyContinue

ssh -o BatchMode=yes "${RemoteUser}@${DropletIp}" "mkdir -p ${RemoteBackendDir} && tar -xzf /tmp/backend_bundle.tar.gz -C ${RemoteBackendDir} && rm -f /tmp/backend_bundle.tar.gz"
Write-Host "Backend API code deployed!" -ForegroundColor Green

# 5. Configure Systemd, Nginx, and restart services on Droplet
Write-Host "`n[5/5] Reloading Nginx and restarting backend service on Droplet..." -ForegroundColor Yellow

$setupScriptContent = @'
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
cd /var/www/eduminds-vocational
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
WorkingDirectory=/var/www/eduminds-vocational
Environment="PATH=/var/www/eduminds-vocational/.venv/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
Environment="PYTHONPATH=/var/www/eduminds-vocational"
EnvironmentFile=-/var/www/eduminds-vocational/.env
ExecStart=/var/www/eduminds-vocational/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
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
'@

$tempScriptFile = [System.IO.Path]::GetTempFileName()
Set-Content -Path $tempScriptFile -Value $setupScriptContent -Encoding Ascii
scp -o BatchMode=yes $tempScriptFile "${RemoteUser}@${DropletIp}:/tmp/remote_setup.sh"
Remove-Item $tempScriptFile -Force -ErrorAction SilentlyContinue

ssh -o BatchMode=yes "${RemoteUser}@${DropletIp}" "bash /tmp/remote_setup.sh && rm -f /tmp/remote_setup.sh"

Write-Host "`n=========================================================" -ForegroundColor Green
Write-Host "Deployment Complete! EduMinds is live at:" -ForegroundColor Green
Write-Host "   Web Frontend (HTTP):  http://$DropletIp/" -ForegroundColor Cyan
Write-Host "   Web Frontend (HTTPS): https://$DropletIp/" -ForegroundColor Cyan
Write-Host "   API Health:           http://$DropletIp/health" -ForegroundColor Cyan
Write-Host "   API Docs:             http://$DropletIp/docs" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Green
