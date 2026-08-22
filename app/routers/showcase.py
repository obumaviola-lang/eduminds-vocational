"""
app/routers/showcase.py

Peer Showcase Gallery Endpoints:
- S3-compatible file upload for student workshop project photos/videos
- Community project feed with filtering by trade, search, and sorting
- Upvoting with instant XP rewards
- Peer comments and constructive feedback
"""

import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from app import models, database, auth_utils
from app.schemas_showcase import (
    ShowcasePostCreate,
    ShowcasePostOut,
    ShowcaseFeedResponse,
    ShowcaseCommentCreate,
    ShowcaseCommentOut,
    ShowcaseUpvoteResponse,
    ShowcaseUploadResponse,
)
from app.services.storage_service import save_uploaded_file
from app.services.gamification_service import award_xp

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/showcase", tags=["Peer Showcase Gallery"])


@router.post(
    "/upload",
    response_model=ShowcaseUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload project photo or video (S3-compatible / local storage)",
)
async def upload_showcase_media(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Uploads a student's practical project media to S3 or local storage."""
    url, filename, size_bytes, storage_type = await save_uploaded_file(file, subfolder="showcase")
    content_type = file.content_type or "image/jpeg"

    return ShowcaseUploadResponse(
        url=url,
        filename=filename,
        content_type=content_type,
        size_bytes=size_bytes,
        storage_type=storage_type,
    )


@router.post(
    "/posts",
    response_model=ShowcasePostOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new showcase post",
)
def create_showcase_post(
    payload: ShowcasePostCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Publishes a student build to the community feed and awards gamification XP."""
    post = models.ShowcasePost(
        user_id=current_user.id,
        skill_id=payload.skill_id,
        title=payload.title,
        description=payload.description,
        image_url=payload.image_url,
        media_type=payload.media_type or "image",
        tags=payload.tags or [],
        upvotes_count=0,
        comments_count=0,
    )
    db.add(post)
    db.commit()
    db.refresh(post)

    # Award Gamification XP for sharing a build
    award_xp(
        db=db,
        user=current_user,
        activity_type="showcase_posted",
        description=f"Shared '{post.title}' in the Peer Showcase Gallery",
    )

    author_name = getattr(current_user, "full_name", None) or current_user.username
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == post.skill_id).first() if post.skill_id else None
    track_title = getattr(skill, "title", None) or getattr(skill, "name", None) if skill else None

    return ShowcasePostOut(
        id=post.id,
        user_id=post.user_id,
        author_name=author_name,
        author_role=current_user.role or "Student",
        skill_id=post.skill_id,
        track_title=track_title,
        title=post.title,
        description=post.description,
        image_url=post.image_url,
        media_type=post.media_type,
        tags=post.tags or [],
        upvotes_count=0,
        comments_count=0,
        is_featured=post.is_featured,
        has_upvoted=False,
        created_at=post.created_at,
        updated_at=post.updated_at,
        recent_comments=[],
    )


@router.get(
    "/posts",
    response_model=ShowcaseFeedResponse,
    summary="Get filterable showcase feed",
)
def get_showcase_feed(
    skill_id: Optional[int] = Query(None, description="Filter by vocational skill ID"),
    sort_by: str = Query("newest", description="newest, trending, or top"),
    q: Optional[str] = Query(None, description="Search keyword matching title, description, or tags"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    current_user: Optional[models.User] = Depends(auth_utils.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """Retrieves community showcase posts with pagination, trade filtering, and upvote status."""
    query = db.query(models.ShowcasePost)

    if skill_id is not None:
        query = query.filter(models.ShowcasePost.skill_id == skill_id)

    if q:
        query = query.filter(
            or_(
                models.ShowcasePost.title.ilike(f"%{q}%"),
                models.ShowcasePost.description.ilike(f"%{q}%"),
            )
        )

    if sort_by == "top":
        query = query.order_by(models.ShowcasePost.upvotes_count.desc(), models.ShowcasePost.created_at.desc())
    elif sort_by == "trending":
        query = query.order_by((models.ShowcasePost.upvotes_count + models.ShowcasePost.comments_count).desc())
    else:  # newest
        query = query.order_by(models.ShowcasePost.created_at.desc())

    total = query.count()
    start_idx = (page - 1) * limit
    posts = query.offset(start_idx).limit(limit).all()

    # Pre-fetch user upvotes if logged in
    user_upvoted_ids = set()
    if current_user:
        upvote_rows = (
            db.query(models.ShowcaseUpvote.post_id)
            .filter(models.ShowcaseUpvote.user_id == current_user.id)
            .all()
        )
        user_upvoted_ids = {r[0] for r in upvote_rows}

    post_cards: List[ShowcasePostOut] = []
    for p in posts:
        author = db.query(models.User).filter(models.User.id == p.user_id).first()
        author_name = getattr(author, "full_name", None) or (author.username if author else "Student")
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == p.skill_id).first() if p.skill_id else None
        track_title = getattr(skill, "title", None) or getattr(skill, "name", None) if skill else None

        # Fetch up to 2 recent comments
        comments = (
            db.query(models.ShowcaseComment)
            .filter(models.ShowcaseComment.post_id == p.id)
            .order_by(models.ShowcaseComment.created_at.asc())
            .limit(2)
            .all()
        )
        recent_comments = []
        for c in comments:
            c_author = db.query(models.User).filter(models.User.id == c.user_id).first()
            c_author_name = getattr(c_author, "full_name", None) or (c_author.username if c_author else "Peer")
            recent_comments.append(
                ShowcaseCommentOut(
                    id=c.id,
                    post_id=c.post_id,
                    user_id=c.user_id,
                    author_name=c_author_name,
                    content=c.content,
                    created_at=c.created_at,
                )
            )

        post_cards.append(
            ShowcasePostOut(
                id=p.id,
                user_id=p.user_id,
                author_name=author_name,
                author_role=getattr(author, "role", "student") if author else "student",
                skill_id=p.skill_id,
                track_title=track_title,
                title=p.title,
                description=p.description,
                image_url=p.image_url,
                media_type=p.media_type,
                tags=p.tags or [],
                upvotes_count=p.upvotes_count or 0,
                comments_count=p.comments_count or 0,
                is_featured=p.is_featured,
                has_upvoted=p.id in user_upvoted_ids,
                created_at=p.created_at,
                updated_at=p.updated_at,
                recent_comments=recent_comments,
            )
        )

    return ShowcaseFeedResponse(
        total=total,
        page=page,
        limit=limit,
        posts=post_cards,
    )


@router.get(
    "/posts/{post_id}",
    response_model=ShowcasePostOut,
    summary="Get single showcase post with all comments",
)
def get_showcase_post_detail(
    post_id: int,
    current_user: Optional[models.User] = Depends(auth_utils.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """Retrieves full details and comment thread for a showcase post."""
    post = db.query(models.ShowcasePost).filter(models.ShowcasePost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Showcase post with ID {post_id} not found.",
        )

    author = db.query(models.User).filter(models.User.id == post.user_id).first()
    author_name = getattr(author, "full_name", None) or (author.username if author else "Student")
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == post.skill_id).first() if post.skill_id else None
    track_title = getattr(skill, "title", None) or getattr(skill, "name", None) if skill else None

    has_upvoted = False
    if current_user:
        has_upvoted = bool(
            db.query(models.ShowcaseUpvote)
            .filter(models.ShowcaseUpvote.post_id == post.id, models.ShowcaseUpvote.user_id == current_user.id)
            .first()
        )

    comments = (
        db.query(models.ShowcaseComment)
        .filter(models.ShowcaseComment.post_id == post.id)
        .order_by(models.ShowcaseComment.created_at.asc())
        .all()
    )
    comments_out = []
    for c in comments:
        c_author = db.query(models.User).filter(models.User.id == c.user_id).first()
        c_author_name = getattr(c_author, "full_name", None) or (c_author.username if c_author else "Peer")
        comments_out.append(
            ShowcaseCommentOut(
                id=c.id,
                post_id=c.post_id,
                user_id=c.user_id,
                author_name=c_author_name,
                content=c.content,
                created_at=c.created_at,
            )
        )

    return ShowcasePostOut(
        id=post.id,
        user_id=post.user_id,
        author_name=author_name,
        author_role=getattr(author, "role", "student") if author else "student",
        skill_id=post.skill_id,
        track_title=track_title,
        title=post.title,
        description=post.description,
        image_url=post.image_url,
        media_type=post.media_type,
        tags=post.tags or [],
        upvotes_count=post.upvotes_count or 0,
        comments_count=len(comments),
        is_featured=post.is_featured,
        has_upvoted=has_upvoted,
        created_at=post.created_at,
        updated_at=post.updated_at,
        recent_comments=comments_out,
    )


@router.post(
    "/posts/{post_id}/upvote",
    response_model=ShowcaseUpvoteResponse,
    summary="Toggle upvote on a showcase post",
)
def toggle_upvote_showcase_post(
    post_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Toggles upvote for the current student and awards gamification XP."""
    post = db.query(models.ShowcasePost).filter(models.ShowcasePost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Showcase post with ID {post_id} not found.",
        )

    existing_upvote = (
        db.query(models.ShowcaseUpvote)
        .filter(models.ShowcaseUpvote.post_id == post_id, models.ShowcaseUpvote.user_id == current_user.id)
        .first()
    )

    xp_awarded = 0
    if existing_upvote:
        # Remove upvote
        db.delete(existing_upvote)
        post.upvotes_count = max(0, (post.upvotes_count or 1) - 1)
        db.commit()
        db.refresh(post)
        return ShowcaseUpvoteResponse(
            post_id=post_id,
            upvoted=False,
            upvotes_count=post.upvotes_count,
            xp_awarded=0,
            message="Upvote removed.",
        )
    else:
        # Add upvote
        new_upvote = models.ShowcaseUpvote(post_id=post_id, user_id=current_user.id)
        db.add(new_upvote)
        post.upvotes_count = (post.upvotes_count or 0) + 1
        db.commit()
        db.refresh(post)

        # Award Gamification XP
        xp_awarded, _, _, _ = award_xp(
            db=db,
            user=current_user,
            activity_type="upvote_given",
            description=f"Upvoted '{post.title}'",
        )

        return ShowcaseUpvoteResponse(
            post_id=post_id,
            upvoted=True,
            upvotes_count=post.upvotes_count,
            xp_awarded=xp_awarded,
            message="Upvoted! +10 XP awarded.",
        )


@router.post(
    "/posts/{post_id}/comments",
    response_model=ShowcaseCommentOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add a comment to a showcase post",
)
def add_showcase_comment(
    post_id: int,
    payload: ShowcaseCommentCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Adds a constructive feedback comment to a showcase build and awards XP."""
    post = db.query(models.ShowcasePost).filter(models.ShowcasePost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Showcase post with ID {post_id} not found.",
        )

    comment = models.ShowcaseComment(
        post_id=post_id,
        user_id=current_user.id,
        content=payload.content,
    )
    db.add(comment)
    post.comments_count = (post.comments_count or 0) + 1
    db.commit()
    db.refresh(comment)

    # Award Gamification XP for constructive feedback
    award_xp(
        db=db,
        user=current_user,
        activity_type="comment_posted",
        description=f"Commented on '{post.title}'",
    )

    author_name = getattr(current_user, "full_name", None) or current_user.username

    return ShowcaseCommentOut(
        id=comment.id,
        post_id=comment.post_id,
        user_id=comment.user_id,
        author_name=author_name,
        content=comment.content,
        created_at=comment.created_at,
    )


@router.delete(
    "/posts/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete student's showcase post",
)
def delete_showcase_post(
    post_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Deletes a showcase post owned by the current student (or admin)."""
    post = db.query(models.ShowcasePost).filter(models.ShowcasePost.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Showcase post with ID {post_id} not found.",
        )

    if post.user_id != current_user.id and not getattr(current_user, "is_admin", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own showcase posts.",
        )

    db.delete(post)
    db.commit()
    return None
