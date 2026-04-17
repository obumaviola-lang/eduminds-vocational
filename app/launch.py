cat << 'EOF' > launch.py
import os
import requests
import json

# --- CONFIGURATION ---
BASE_URL = os.environ.get("APP_BASE_URL", "https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net")
USER_CREDENTIALS = {
    "username": os.environ.get("ADMIN_USERNAME", "obumaniebisu"),
    "password": os.environ.get("ADMIN_PASSWORD", ""),
}

def run_mission():
    print("🚀 [1/3] Authenticating as Admin...")
    
    # 1. Login to get Bearer Token
    try:
        auth_res = requests.post(f"{BASE_URL}/token", data=USER_CREDENTIALS)
        auth_res.raise_for_status()
        token = auth_res.json().get("access_token")
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        print("✅ Authentication Successful.")

        # 2. Ensure a Skill exists (id: 1)
        print("🛠️ [2/3] Verifying Vocational Categories...")
        skill_payload = {
            "name": "Vocational Sewing & Pattern Drafting",
            "description": "Master the art of garment construction and design."
        }
        # We try to create it; if it exists, the server will just return an error we can ignore
        requests.post(f"{BASE_URL}/admin/skills", json=skill_payload, headers=headers)

        # 3. Send the Broadcast
        print("📢 [3/3] Sending Global Broadcast...")
        broadcast_payload = {
            "skill_id": 1,
            "title": "Welcome to EduMinds!",
            "content": "Our Vocational Sewing & Pattern Drafting courses are now live. Get your fabrics ready!",
            "category": "announcement"
        }

        final_res = requests.post(f"{BASE_URL}/admin/broadcast", json=broadcast_payload, headers=headers)
        
        if final_res.status_code == 201:
            print("\n✨ MISSION ACCOMPLISHED!")
            print(f"🎉 Broadcast Live: {json.dumps(final_res.json(), indent=2)}")
        else:
            print(f"\n❌ API Error ({final_res.status_code}): {final_res.text}")

    except Exception as e:
        print(f"\n❌ Critical Connection Error: {str(e)}")

if __name__ == "__main__":
    run_mission()
EOF