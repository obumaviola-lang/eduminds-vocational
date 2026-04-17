import os
import requests
import json

BASE_URL = os.environ.get("APP_BASE_URL", "https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net")
USER_CREDENTIALS = {
    "username": os.environ.get("ADMIN_USERNAME", "obumaniebisu"),
    "password": os.environ.get("ADMIN_PASSWORD", ""),
}

def run_mission():
    print("🚀 [1/3] Authenticating...")
    try:
        auth_res = requests.post(f"{BASE_URL}/token", data=USER_CREDENTIALS)
        auth_res.raise_for_status()
        token = auth_res.json().get("access_token")
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        
        print("🛠️ [2/3] Ensuring Skill Category exists...")
        requests.post(f"{BASE_URL}/admin/skills", json={"name": "Vocational Arts", "description": "General track"}, headers=headers)

        print("📢 [3/3] Sending Global Broadcast...")
        broadcast_payload = {
            "skill_id": 1,
            "title": "Welcome to EduMinds!",
            "content": "Our Vocational Sewing & Pattern Drafting courses are now live. Get your fabrics ready!",
            "category": "announcement"
        }
        final_res = requests.post(f"{BASE_URL}/admin/broadcast", json=broadcast_payload, headers=headers)
        
        if final_res.status_code == 201:
            print("\n✨ MISSION ACCOMPLISHED! Broadcast is LIVE.")
        else:
            print(f"\n❌ API Error ({final_res.status_code}): {final_res.text}")
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")

if __name__ == "__main__":
    run_mission()
