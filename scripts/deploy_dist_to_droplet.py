import os
import subprocess
import sys

DROPLET = "root@67.205.146.185"
LOCAL_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "web", "dist")

def run(cmd):
    print(f"Running: {cmd}")
    res = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"ERROR (exit {res.returncode}):\n{res.stderr}\n{res.stdout}")
        return False, res.stdout + res.stderr
    print(f"SUCCESS:\n{res.stdout}")
    return True, res.stdout

def main():
    if not os.path.exists(LOCAL_DIST):
        print(f"Dist dir {LOCAL_DIST} not found!")
        sys.exit(1)
    
    # 1. Sync dist files using scp
    print("Uploading frontend dist bundle to droplet...")
    # Tar locally and untar remotely for fast single upload
    tar_path = os.path.join(os.path.dirname(__file__), "dist.tar.gz")
    
    # Create tar archive of dist
    run(f'tar -czf "{tar_path}" -C "{LOCAL_DIST}" .')
    
    # SCP tar to droplet
    ok, out = run(f'scp "{tar_path}" {DROPLET}:/tmp/dist.tar.gz')
    if not ok:
        print("Failed to scp dist tar")
        sys.exit(1)
        
    # Remotely unpack and update both directories, restart backend, reload nginx
    remote_cmds = """
set -e
mkdir -p /var/www/eduminds-vocational/frontend/web/dist
mkdir -p /var/www/eduminds

# Extract to both web roots
tar -xzf /tmp/dist.tar.gz -C /var/www/eduminds-vocational/frontend/web/dist/
tar -xzf /tmp/dist.tar.gz -C /var/www/eduminds/
rm -f /tmp/dist.tar.gz

# Ensure uploads directory exists and permissions are good
mkdir -p /var/www/eduminds/uploads/videos
mkdir -p /var/www/eduminds-vocational/uploads/videos
chmod -R 775 /var/www/eduminds/uploads /var/www/eduminds-vocational/uploads || true

# Test and reload nginx
nginx -t && systemctl reload nginx

# Restart eduminds-backend
systemctl restart eduminds-backend.service || systemctl restart eduminds-backend || true

echo "DEPLOY_COMPLETE"
"""
    # Write remote script and execute
    run(f'ssh {DROPLET} "{remote_cmds}"')
    
    if os.path.exists(tar_path):
        os.remove(tar_path)
    print("Deployment finished.")

if __name__ == "__main__":
    main()
