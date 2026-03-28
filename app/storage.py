import os
from datetime import datetime, timedelta
from azure.storage.blob import BlobServiceClient, generate_blob_sas, BlobSasPermissions
from dotenv import load_dotenv

# 1. Load your keys
load_dotenv()
CONNECTION_STRING = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
CONTAINER_NAME = os.getenv("CONTAINER_NAME", "practical-submissions")

if not CONNECTION_STRING:
    raise ValueError("AZURE_STORAGE_CONNECTION_STRING must be set in environment variables.")

# 2. Setup the Azure Client
blob_service_client = BlobServiceClient.from_connection_string(CONNECTION_STRING)

def upload_video_to_azure(file, student_id):
    """Uploads the video and returns the blob name."""
    blob_name = f"student_{student_id}/{file.filename}"
    blob_client = blob_service_client.get_blob_client(container=CONTAINER_NAME, blob=blob_name)
    blob_client.upload_blob(file.file, overwrite=True)
    return blob_name


def upload_assignment_video(file, user_id: int, skill_id: int):
    """
    Upload assignment video with naming convention: user_{user_id}_skill_{skill_id}_{timestamp}.mp4
    Returns blob_name for storage in database.
    """
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    blob_name = f"assignments/user_{user_id}_skill_{skill_id}_{timestamp}.mp4"
    blob_client = blob_service_client.get_blob_client(container=CONTAINER_NAME, blob=blob_name)
    blob_client.upload_blob(file.file, overwrite=True)
    return blob_name


def get_video_url(blob_name: str, expiry_hours: int = 720):  # 30 days default
    """Get a temporary SAS URL for video access."""
    return generate_temp_url(blob_name, expiry_hours)


def generate_temp_url(blob_name: str, expiry_hours: int = 2):
    """Generates a secure, temporary view link for the video."""
    sas_token = generate_blob_sas(
        account_name=blob_service_client.account_name,
        account_key=blob_service_client.credential.account_key,
        container_name=CONTAINER_NAME,
        blob_name=blob_name,
        permission=BlobSasPermissions(read=True),
        expiry=datetime.utcnow() + timedelta(hours=expiry_hours)
    )
    return f"https://{blob_service_client.account_name}.blob.core.windows.net/{CONTAINER_NAME}/{blob_name}?{sas_token}"

def generate_upload_sas(blob_name: str, expiry_minutes: int = 15):
    """Generates a secure SAS URL for uploading a new blob from client-side."""
    sas_token = generate_blob_sas(
        account_name=blob_service_client.account_name,
        account_key=blob_service_client.credential.account_key,
        container_name=CONTAINER_NAME,
        blob_name=blob_name,
        permission=BlobSasPermissions(create=True, write=True),
        expiry=datetime.utcnow() + timedelta(minutes=expiry_minutes)
    )
    return f"https://{blob_service_client.account_name}.blob.core.windows.net/{CONTAINER_NAME}/{blob_name}?{sas_token}"