import os
from datetime import datetime, timedelta
from azure.storage.blob import BlobServiceClient, generate_blob_sas, BlobSasPermissions
from dotenv import load_dotenv

# 1. Load your keys
load_dotenv()
CONTAINER_NAME = os.getenv("CONTAINER_NAME", "practical-submissions")

# 2. Lazily-initialised Azure client – avoids a crash at import time when the
#    environment variable is not yet available (e.g. during a cold start before
#    Azure injects the App Settings).
_blob_service_client: BlobServiceClient | None = None


def _get_blob_service_client() -> BlobServiceClient:
    global _blob_service_client
    if _blob_service_client is None:
        conn_str = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
        if not conn_str:
            raise ValueError("AZURE_STORAGE_CONNECTION_STRING must be set in environment variables.")
        _blob_service_client = BlobServiceClient.from_connection_string(conn_str)
    return _blob_service_client


def upload_video_to_azure(file, student_id):
    """Uploads the video and returns the blob name."""
    client = _get_blob_service_client()
    blob_name = f"student_{student_id}/{file.filename}"
    blob_client = client.get_blob_client(container=CONTAINER_NAME, blob=blob_name)
    blob_client.upload_blob(file.file, overwrite=True)
    return blob_name


def upload_assignment_video(file, user_id: int, skill_id: int):
    """
    Upload assignment video with naming convention: user_{user_id}_skill_{skill_id}_{timestamp}.mp4
    Returns blob_name for storage in database.
    """
    client = _get_blob_service_client()
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    blob_name = f"assignments/user_{user_id}_skill_{skill_id}_{timestamp}.mp4"
    blob_client = client.get_blob_client(container=CONTAINER_NAME, blob=blob_name)
    blob_client.upload_blob(file.file, overwrite=True)
    return blob_name


def get_video_url(blob_name: str, expiry_hours: int = 720):  # 30 days default
    """Get a temporary SAS URL for video access."""
    return generate_temp_url(blob_name, expiry_hours)


def generate_temp_url(blob_name: str, expiry_hours: int = 2):
    """Generates a secure, temporary view link for the video."""
    client = _get_blob_service_client()
    sas_token = generate_blob_sas(
        account_name=client.account_name,
        account_key=client.credential.account_key,
        container_name=CONTAINER_NAME,
        blob_name=blob_name,
        permission=BlobSasPermissions(read=True),
        expiry=datetime.utcnow() + timedelta(hours=expiry_hours)
    )
    return f"https://{client.account_name}.blob.core.windows.net/{CONTAINER_NAME}/{blob_name}?{sas_token}"


def generate_upload_sas(blob_name: str, expiry_minutes: int = 15):
    """Generates a secure SAS URL for uploading a new blob from client-side."""
    client = _get_blob_service_client()
    sas_token = generate_blob_sas(
        account_name=client.account_name,
        account_key=client.credential.account_key,
        container_name=CONTAINER_NAME,
        blob_name=blob_name,
        permission=BlobSasPermissions(create=True, write=True),
        expiry=datetime.utcnow() + timedelta(minutes=expiry_minutes)
    )
    return f"https://{client.account_name}.blob.core.windows.net/{CONTAINER_NAME}/{blob_name}?{sas_token}"