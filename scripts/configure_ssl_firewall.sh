#!/usr/bin/env bash
set -e

echo "=== [1/3] Generating SSL Certificate with IP SAN for 67.205.146.185 ==="
mkdir -p /etc/ssl/certs /etc/ssl/private

openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
  -keyout /etc/ssl/private/eduminds.key \
  -out /etc/ssl/certs/eduminds.crt \
  -subj "/C=NG/ST=Bayelsa/L=Yenagoa/O=EduMinds/OU=Engineering/CN=67.205.146.185" \
  -addext "subjectAltName = IP:67.205.146.185,IP:127.0.0.1,DNS:localhost"

chmod 600 /etc/ssl/private/eduminds.key
chmod 644 /etc/ssl/certs/eduminds.crt
echo "✓ SSL Certificate successfully generated!"

echo "=== [2/3] Validating and Reloading Nginx ==="
nginx -t
systemctl reload nginx
echo "✓ Nginx reloaded with SSL and Dual-Stack listeners!"

echo "=== [3/3] Configuring UFW Firewall ==="
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow "Nginx Full"
ufw --force enable
ufw status verbose
echo "✓ Firewall rules successfully applied!"
