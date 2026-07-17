"""add broadcast read status

Revision ID: 5a2ddb0e1c4f
Revises: 2a8bf4b0f9d4
Create Date: 2026-03-26 10:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '5a2ddb0e1c4f'
down_revision = '2a8bf4b0f9d4'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'broadcast_read_status',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('broadcast_id', sa.Integer(), sa.ForeignKey('instructor_broadcasts.id', ondelete='CASCADE'), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('read_at', sa.DateTime(timezone=True), server_default=sa.text('GETUTCDATE()'), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('broadcast_read_status')
