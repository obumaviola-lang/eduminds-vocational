"""add user_progress table and mentor auth_id/profile_image columns

Revision ID: e1f2a3b4c5d6
Revises: d4e5f6a7b8c9
Create Date: 2026-04-22 12:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'e1f2a3b4c5d6'
down_revision: Union[str, Sequence[str], None] = 'd4e5f6a7b8c9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. user_progress table ────────────────────────────────────────────────
    op.create_table(
        'user_progress',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('roadmap_id', sa.Integer(), nullable=False),
        sa.Column('stage_index', sa.Integer(), nullable=False),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column(
            'updated_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=True,
        ),
        sa.ForeignKeyConstraint(['roadmap_id'], ['skill_roadmaps.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.UniqueConstraint('user_id', 'roadmap_id', 'stage_index', name='uq_user_progress_stage'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_user_progress_id'), 'user_progress', ['id'], unique=False)
    op.create_index(op.f('ix_user_progress_user_id'), 'user_progress', ['user_id'], unique=False)
    op.create_index(op.f('ix_user_progress_roadmap_id'), 'user_progress', ['roadmap_id'], unique=False)

    # ── 2. mentors: auth_id + profile_image columns ───────────────────────────
    op.add_column('mentors', sa.Column('auth_id', sa.String(length=255), nullable=True))
    op.add_column('mentors', sa.Column('profile_image', sa.String(length=500), nullable=True))
    op.create_index(op.f('ix_mentors_auth_id'), 'mentors', ['auth_id'], unique=True)


def downgrade() -> None:
    # ── 2. remove mentor columns ──────────────────────────────────────────────
    op.drop_index(op.f('ix_mentors_auth_id'), table_name='mentors')
    op.drop_column('mentors', 'profile_image')
    op.drop_column('mentors', 'auth_id')

    # ── 1. drop user_progress ─────────────────────────────────────────────────
    op.drop_index(op.f('ix_user_progress_roadmap_id'), table_name='user_progress')
    op.drop_index(op.f('ix_user_progress_user_id'), table_name='user_progress')
    op.drop_index(op.f('ix_user_progress_id'), table_name='user_progress')
    op.drop_table('user_progress')
