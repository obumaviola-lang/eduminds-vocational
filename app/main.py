from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, EmailStr

# Internal imports
from app import models, auth, database

# 1. Initialize database tables
models.Base.metadata.create_all(bind=database.engine)

# 2. SEED ADMIN USER
def seed_admin():
    db = database.SessionLocal()
    try:
        admin = db.query(models.User).filter(models.User.username == "admin").first()
        if not admin:
            new_admin = models.User(
                username="admin",
                email="admin@eduminds.com",
                hashed_password=auth.get_password_hash("admin123"),
                role="admin",
                is_admin=True
            )
            db.add(new_admin)
            db.commit()
            print("--- Admin user 'admin' created ---")
    finally:
        db.close()

seed_admin()

app = FastAPI(title="Eduminds Backend")

# --- 3. AI VALIDATION LOGIC ---
def run_ai_logic(full_name: str, enrollment_id: str):
    feedback = []
    needs_fix = False
    if not enrollment_id.startswith("EDU"):
        feedback.append("Missing 'EDU' prefix in ID.")
        needs_fix = True
    if len(full_name.split()) < 2:
        feedback.append("Name appears incomplete (only one word).")
        needs_fix = True
    return {
        "ai_approved": not needs_fix,
        "ai_feedback": " | ".join(feedback) if feedback else "AI Verified",
        "needs_correction": needs_fix
    }

# --- 4. SCHEMAS (Internal for main logic) ---
class SkillCreate(BaseModel):
    name: str
    description: Optional[str] = None

class LessonCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    skill_id: int
    order_index: int = 0

class StudentCreate(BaseModel):
    full_name: str
    email: EmailStr
    enrollment_id: str
    skill_id: int

# --- 5. ROUTES ---

@app.get("/")
def health_check():
    return {"status": "healthy", "version": "1.3.0", "tier": "Azure-Free-Optimized"}

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

# --- 6. LESSON MANAGEMENT (STEP 2) ---

@app.post("/admin/lessons", status_code=201)
def add_lesson(lesson: LessonCreate, db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    # Verify skill exists first
    if not db.query(models.Skill).filter(models.Skill.id == lesson.skill_id).first():
        raise HTTPException(status_code=404, detail="Skill not found")
    
    new_lesson = models.Lesson(**lesson.model_dump())
    db.add(new_lesson)
    db.commit()
    db.refresh(new_lesson)
    return new_lesson

@app.get("/skills/{skill_id}/lessons")
def get_skill_lessons(skill_id: int, db: Session = Depends(database.get_db)):
    """Fetch all lessons for a specific skill (Ordered)."""
    return db.query(models.Lesson).filter(models.Lesson.skill_id == skill_id).order_by(models.Lesson.order_index).all()

# --- 7. STUDENT MANAGEMENT (AI + ADMIN APPROVAL) ---

@app.post("/admin/students", status_code=201)
def register_student(student: StudentCreate, db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    if db.query(models.Student).filter(models.Student.email == student.email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    
    ai_check = run_ai_logic(student.full_name, student.enrollment_id)
    new_student = models.Student(
        **student.model_dump(),
        ai_approved=ai_check["ai_approved"],
        ai_feedback=ai_check["ai_feedback"],
        needs_correction=ai_check["needs_correction"]
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    return new_student

@app.get("/admin/flagged")
def list_flagged_students(db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    return db.query(models.Student).filter(models.Student.needs_correction == True).all()

@app.patch("/admin/students/{student_id}/approve")
def admin_final_approval(student_id: int, db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    db_student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not db_student:
        raise HTTPException(status_code=404, detail="Student not found")
    db_student.needs_correction = False
    db_student.ai_approved = True
    db_student.ai_feedback = f"Manually approved by {current_admin.username}"
    db.commit()
    return {"message": "Student approved and finalized"}

# --- 8. SKILL MANAGEMENT ---

@app.post("/admin/skills")
def add_skill(skill: SkillCreate, db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    if db.query(models.Skill).filter(models.Skill.name == skill.name).first():
        raise HTTPException(status_code=400, detail="Skill already exists")
    new_skill = models.Skill(**skill.model_dump())
    db.add(new_skill)
    db.commit()
    db.refresh(new_skill)
    return new_skill

@app.get("/admin/students")
def list_students(skip: int = 0, limit: int = 10, db: Session = Depends(database.get_db), current_admin=Depends(auth.admin_required)):
    return db.query(models.Student).offset(skip).limit(limit).all()