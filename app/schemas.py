from pydantic import BaseModel, EmailStr
from typing import Optional, List

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    is_admin: bool
    role: str

    class Config:
        from_attributes = True

# --- LESSON SCHEMAS (STEP 2) ---

class LessonCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    skill_id: int
    order_index: int = 0

class LessonOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    video_url: Optional[str]
    skill_id: int
    order_index: int

    class Config:
        from_attributes = True

# --- SKILL SCHEMAS ---

class SkillCreate(BaseModel):
    name: str
    description: Optional[str] = None
    is_free: bool = True

class SkillOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    is_free: bool

    class Config:
        from_attributes = True

# Advanced schema to show a Skill and all its Lessons together
class SkillWithLessons(SkillOut):
    lessons: List[LessonOut] = []

# --- STUDENT SCHEMAS ---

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
    ai_approved: bool
    ai_feedback: Optional[str] = None
    needs_correction: bool

    class Config:
        from_attributes = True