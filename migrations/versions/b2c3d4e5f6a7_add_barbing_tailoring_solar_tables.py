"""add barbing_submissions, tailoring_submissions, solar_calculations tables

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-30 11:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create barbing_submissions, tailoring_submissions, and solar_calculations tables."""
    # --- barbing_submissions ---
    op.create_table(
        'barbing_submissions',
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
    op.create_index(op.f('ix_barbing_submissions_id'), 'barbing_submissions', ['id'], unique=False)
    op.create_index(op.f('ix_barbing_submissions_user_id'), 'barbing_submissions', ['user_id'], unique=False)

    # --- tailoring_submissions ---
    op.create_table(
        'tailoring_submissions',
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
    op.create_index(op.f('ix_tailoring_submissions_id'), 'tailoring_submissions', ['id'], unique=False)
    op.create_index(op.f('ix_tailoring_submissions_user_id'), 'tailoring_submissions', ['user_id'], unique=False)

    # --- solar_calculations ---
    op.create_table(
        'solar_calculations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('daily_kwh', sa.Float(), nullable=False),
        sa.Column('autonomy_days', sa.Float(), nullable=False),
        sa.Column('panel_watts', sa.Float(), nullable=False),
        sa.Column('panel_count', sa.Integer(), nullable=False),
        sa.Column('battery_kwh', sa.Float(), nullable=False),
        sa.Column('battery_count', sa.Integer(), nullable=False),
        sa.Column('peak_sun_hours', sa.Float(), nullable=False),
        sa.Column('ai_summary', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_solar_calculations_id'), 'solar_calculations', ['id'], unique=False)
    op.create_index(op.f('ix_solar_calculations_user_id'), 'solar_calculations', ['user_id'], unique=False)


def downgrade() -> None:
    """Drop barbing_submissions, tailoring_submissions, and solar_calculations tables."""
    op.drop_index(op.f('ix_solar_calculations_user_id'), table_name='solar_calculations')
    op.drop_index(op.f('ix_solar_calculations_id'), table_name='solar_calculations')
    op.drop_table('solar_calculations')

    op.drop_index(op.f('ix_tailoring_submissions_user_id'), table_name='tailoring_submissions')
    op.drop_index(op.f('ix_tailoring_submissions_id'), table_name='tailoring_submissions')
    op.drop_table('tailoring_submissions')

    op.drop_index(op.f('ix_barbing_submissions_user_id'), table_name='barbing_submissions')
    op.drop_index(op.f('ix_barbing_submissions_id'), table_name='barbing_submissions')
    op.drop_table('barbing_submissions')
