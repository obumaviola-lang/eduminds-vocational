from pydantic import BaseModel, EmailStr
from typing import Optional

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    is_admin: bool # Added this so the frontend knows your role
    role: str

    class Config:
        from_attributes = True

# --- ADD THESE FOR THE STUDENT SYSTEM ---

class StudentCreate(BaseModel):
    full_name: str
    email: EmailStr
    enrollment_id: str
    skill_id: int

class StudentOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    enrollment_id: str
    skill_id: int
    is_active: bool
    # These match the new columns in your models.py
    ai_approved: bool
    ai_feedback: Optional[str] = None
    needs_correction: bool

    class Config:
        from_attributes = True