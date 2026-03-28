"""add instructor broadcast

Revision ID: 2a8bf4b0f9d4
Revises: f901d36662f9
Create Date: 2026-03-26 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '2a8bf4b0f9d4'
down_revision = 'f901d36662f9'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'instructor_broadcasts',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('skill_id', sa.Integer(), sa.ForeignKey('skills.id'), nullable=False),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('video_url', sa.String(length=1000), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('GETUTCDATE()'), nullable=True),
    )


def downgrade() -> None:
    op.drop_table('instructor_broadcasts')
