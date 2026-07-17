"""add vocational_skills table

Revision ID: c3f1a2e45d87
Revises: 0d7708ec9eb9
Create Date: 2026-04-20 11:56:22.420000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3f1a2e45d87'
down_revision: Union[str, Sequence[str], None] = '0d7708ec9eb9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create vocational_skills table."""
    op.create_table(
        'vocational_skills',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('category', sa.String(length=100), nullable=False),
        sa.Column('bayelsa_focus', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_vocational_skills_title'), 'vocational_skills', ['title'], unique=False)
    op.create_index(op.f('ix_vocational_skills_category'), 'vocational_skills', ['category'], unique=False)


def downgrade() -> None:
    """Drop vocational_skills table."""
    op.drop_index(op.f('ix_vocational_skills_category'), table_name='vocational_skills')
    op.drop_index(op.f('ix_vocational_skills_title'), table_name='vocational_skills')
    op.drop_table('vocational_skills')
