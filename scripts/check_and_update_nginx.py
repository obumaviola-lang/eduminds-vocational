import os
import re
import subprocess

print("=== Nginx /uploads/ Configuration Inspector & Updater ===")

sites_available_dir = "/etc/nginx/sites-available"
sites_enabled_dir = "/etc/nginx/sites-enabled"

config_files = []
for root, dirs, files in os.walk(sites_available_dir):
    for file in files:
        config_files.append(os.path.join(root, file))

for root, dirs, files in os.walk(sites_enabled_dir):
    for file in files:
        p = os.path.join(root, file)
        if p not in config_files:
            config_files.append(p)

print("Found config files:", config_files)

# Ensure /var/www/eduminds/uploads and /var/www/eduminds-vocational/uploads are linked/created
os.makedirs("/var/www/eduminds/uploads", exist_ok=True)
os.makedirs("/var/www/eduminds-vocational/uploads", exist_ok=True)

# Check if symlink is needed
if not os.path.exists("/var/www/eduminds/uploads/videos") and os.path.exists("/var/www/eduminds-vocational/uploads/videos"):
    try:
        os.symlink("/var/www/eduminds-vocational/uploads/videos", "/var/www/eduminds/uploads/videos")
        print("Created symlink: /var/www/eduminds/uploads/videos -> /var/www/eduminds-vocational/uploads/videos")
    except Exception as e:
        print("Symlink note:", e)

# Update the Nginx configurations
for cfile in config_files:
    if os.path.islink(cfile):
        continue
    try:
        with open(cfile, "r") as f:
            content = f.read()

        if "learneduminds.com" in content or "eduminds" in content or "server_name" in content:
            print(f"Inspecting active server config: {cfile}")
            
            # Check if location /uploads/ exists
            if "location /uploads/" not in content and "location /uploads" not in content:
                print(f"Adding location /uploads/ to {cfile}...")
                upload_block = """
    # Direct static file serving for uploaded video lessons
    location /uploads/ {
        alias /var/www/eduminds/uploads/;
        autoindex off;
        expires 30d;
        add_header Cache-Control "public, no-transform";
        add_header Access-Control-Allow-Origin *;
        add_header Accept-Ranges bytes;
    }
"""
                # Insert before location / or location /api/
                if "location /api/" in content:
                    content = content.replace("location /api/", upload_block + "\n    location /api/", 1)
                elif "location / {" in content:
                    content = content.replace("location / {", upload_block + "\n    location / {", 1)
                else:
                    content = re.sub(r"(server\s*\{)", r"\1\n" + upload_block, content, count=1)

                with open(cfile, "w") as f:
                    f.write(content)
                print(f"Successfully updated {cfile} with /uploads/ alias block.")
            else:
                print(f"location /uploads/ already configured in {cfile}")

    except Exception as exc:
        print(f"Error reading {cfile}: {exc}")

# Test and reload Nginx
print("\nTesting nginx configuration...")
res = subprocess.run(["nginx", "-t"], capture_output=True, text=True)
print("nginx -t stdout:", res.stdout)
print("nginx -t stderr:", res.stderr)

if res.returncode == 0:
    print("Reloading nginx...")
    subprocess.run(["systemctl", "reload", "nginx"])
    print("Nginx successfully reloaded with /uploads/ configuration!")
else:
    print("Nginx test failed! Please check syntax.")
