"""add catering_submissions table

Revision ID: a1b2c3d4e5f6
Revises: e1f2a3b4c5d6
Create Date: 2026-04-30 10:23:17.957000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = 'e1f2a3b4c5d6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create the catering_submissions table for AI Chef's Eye grading."""
    op.create_table(
        'catering_submissions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('image_filename', sa.String(length=255), nullable=False),
        sa.Column('ai_score', sa.Float(), nullable=True),
        sa.Column('ai_tips', sa.Text(), nullable=True),
        sa.Column('ai_summary', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_catering_submissions_id'), 'catering_submissions', ['id'], unique=False)
    op.create_index(op.f('ix_catering_submissions_user_id'), 'catering_submissions', ['user_id'], unique=False)


def downgrade() -> None:
    """Drop the catering_submissions table."""
    op.drop_index(op.f('ix_catering_submissions_user_id'), table_name='catering_submissions')
    op.drop_index(op.f('ix_catering_submissions_id'), table_name='catering_submissions')
    op.drop_table('catering_submissions')
