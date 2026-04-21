"""add message_queue table

Revision ID: 7b3c9e1d2f84
Revises: 3e9c1f2a8b50
Create Date: 2026-04-21 12:49:20.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '7b3c9e1d2f84'
down_revision: Union[str, Sequence[str], None] = '3e9c1f2a8b50'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create the message_queue table for offline-first messaging."""
    op.create_table(
        'message_queue',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('sender_id', sa.Integer(), nullable=False),
        sa.Column('receiver_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column(
            'client_timestamp',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False,
        ),
        sa.Column('status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column(
            'queued_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False,
        ),
        sa.Column('synced_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['receiver_id'], ['users.id']),
        sa.ForeignKeyConstraint(['sender_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_message_queue_id'), 'message_queue', ['id'], unique=False)
    op.create_index(op.f('ix_message_queue_sender_id'), 'message_queue', ['sender_id'], unique=False)
    op.create_index(op.f('ix_message_queue_receiver_id'), 'message_queue', ['receiver_id'], unique=False)
    op.create_index('ix_message_queue_status', 'message_queue', ['status'], unique=False)


def downgrade() -> None:
    """Drop the message_queue table."""
    op.drop_index('ix_message_queue_status', table_name='message_queue')
    op.drop_index(op.f('ix_message_queue_receiver_id'), table_name='message_queue')
    op.drop_index(op.f('ix_message_queue_sender_id'), table_name='message_queue')
    op.drop_index(op.f('ix_message_queue_id'), table_name='message_queue')
    op.drop_table('message_queue')
