"""
app/schemas_showcase.py

Pydantic schemas for the Peer Showcase Gallery:
- Project upload, feed filtering, upvotes, and comments
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ShowcaseCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class ShowcaseCommentOut(BaseModel):
    id: int
    post_id: int
    user_id: int
    author_name: str
    content: str
    created_at: datetime


class ShowcasePostCreate(BaseModel):
    skill_id: Optional[int] = None
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    image_url: str = Field(..., description="Uploaded image URL from S3 / local storage")
    media_type: str = Field("image", max_length=50)
    tags: List[str] = Field(default_factory=list)


class ShowcasePostOut(BaseModel):
    id: int
    user_id: int
    author_name: str
    author_role: Optional[str] = None
    skill_id: Optional[int] = None
    track_title: Optional[str] = None
    title: str
    description: str
    image_url: str
    media_type: str
    tags: List[str]
    upvotes_count: int
    comments_count: int
    is_featured: bool
    has_upvoted: bool = False
    created_at: datetime
    updated_at: datetime
    recent_comments: List[ShowcaseCommentOut] = Field(default_factory=list)


class ShowcaseFeedResponse(BaseModel):
    total: int
    page: int
    limit: int
    posts: List[ShowcasePostOut]


class ShowcaseUpvoteResponse(BaseModel):
    post_id: int
    upvoted: bool
    upvotes_count: int
    xp_awarded: int = 0
    message: str


class ShowcaseUploadResponse(BaseModel):
    url: str
    filename: str
    content_type: str
    size_bytes: int
    storage_type: str  # "s3" or "local"
