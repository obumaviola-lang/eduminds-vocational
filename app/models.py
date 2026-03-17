from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_admin = Column(Boolean, default=False)
    role = Column(String(50), default="student")

class Skill(Base):
    __tablename__ = "skills"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255))
    is_free = Column(Boolean, default=True)
    
    # Allows easy access: skill.lessons (One-to-Many)
    lessons = relationship("Lesson", back_populates="skill", cascade="all, delete-orphan")

class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    video_url = Column(String(255), nullable=True) # For Step 3: Azure Blob URL
    order_index = Column(Integer, default=0) # Keeps lessons in sequence (1, 2, 3...)
    
    # Link to Skill
    skill_id = Column(Integer, ForeignKey("skills.id"))
    skill = relationship("Skill", back_populates="lessons")

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    enrollment_id = Column(String(50), unique=True, nullable=False)
    is_active = Column(Boolean, default=True)
    
    ai_approved = Column(Boolean, default=False)
    ai_feedback = Column(Text, nullable=True) 
    needs_correction = Column(Boolean, default=False) 
    
    skill_id = Column(Integer, ForeignKey("skills.id"))
    skill = relationship("Skill")