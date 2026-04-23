"""add mentors table

Revision ID: d4e5f6a7b8c9
Revises: 7b3c9e1d2f84, c3f1a2e45d87, 5a2ddb0e1c4f
Create Date: 2026-04-22 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'd4e5f6a7b8c9'
down_revision: Union[str, Sequence[str], None] = ('7b3c9e1d2f84', 'c3f1a2e45d87', '5a2ddb0e1c4f')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Initial mentor seed data (formerly the static _MENTOR_ROSTER in main.py)
_SEED_MENTORS = [
    {
        "name": "Engr. Ebiakpo Owei",
        "expertise": "Swamp-Buggy Maintenance",
        "location": "Bayelsa",
        "bio": "15 years servicing off-road swamp vehicles across Bayelsa creeks.",
        "rate_ngn": 5000,
    },
    {
        "name": "Mrs. Patience Alagoa",
        "expertise": "Artisanal Fish Smoking & Processing",
        "location": "Bayelsa",
        "bio": "Expert in traditional Ijaw fish-smoking techniques and market linkages.",
        "rate_ngn": 3500,
    },
    {
        "name": "Mr. Timipre Doubra",
        "expertise": "Boat Engine Repair & Overhaul",
        "location": "Bayelsa",
        "bio": "Certified marine mechanic with deep knowledge of inboard/outboard engines.",
        "rate_ngn": 4500,
    },
    {
        "name": "Barr. Ebiemi Keme",
        "expertise": "Palm Oil Processing & Quality Control",
        "location": "Bayelsa",
        "bio": "Runs a cooperative of 40 producers; specialises in hygienic processing.",
        "rate_ngn": 3000,
    },
    {
        "name": "Engr. Boma Fiberesima",
        "expertise": "Creekside Solar Installation",
        "location": "Bayelsa",
        "bio": "Has installed over 200 solar systems in off-grid Niger Delta communities.",
        "rate_ngn": 6000,
    },
    {
        "name": "Ms. Diepreye Amara",
        "expertise": "Mangrove Timber Carpentry",
        "location": "Bayelsa",
        "bio": "Furniture craftsperson specialising in sustainably harvested mangrove wood.",
        "rate_ngn": 4000,
    },
    {
        "name": "Mr. Tamaraebi Ogoun",
        "expertise": "Freshwater Aquaculture (Catfish & Tilapia)",
        "location": "Bayelsa",
        "bio": "Manages a 3-hectare catfish pond and runs training programmes for youth.",
        "rate_ngn": 3500,
    },
    {
        "name": "Mrs. Ibifuro Eremie",
        "expertise": "Ijaw Traditional Textile & Weaving",
        "location": "Bayelsa",
        "bio": "Preserving indigenous weaving patterns while connecting artisans to export markets.",
        "rate_ngn": 3000,
    },
    {
        "name": "Mr. Preye Tonbra",
        "expertise": "Fashion Design & Tailoring",
        "location": "Bayelsa",
        "bio": "Award-winning fashion designer blending Ijaw prints with modern silhouettes.",
        "rate_ngn": 4000,
    },
    {
        "name": "Ms. Bodere Okotie",
        "expertise": "Catering & Event Food Services",
        "location": "Bayelsa",
        "bio": "Specialist in Niger Delta cuisine for corporate and social events across Yenagoa.",
        "rate_ngn": 3500,
    },
    {
        "name": "Engr. Doubra Kemefa",
        "expertise": "Solar Power & Renewable Energy",
        "location": "Bayelsa",
        "bio": "Renewable energy engineer and 3MTT alumnus helping Bayelsa communities adopt solar power solutions.",
        "rate_ngn": 5500,
    },
    {
        "name": "Mr. Izon Agbara",
        "expertise": "Barbering & Hair Styling",
        "location": "Bayelsa",
        "bio": "Professional barber with 10 years of experience training youth in Yenagoa.",
        "rate_ngn": 3000,
    },
]


def upgrade() -> None:
    """Create mentors table and seed initial roster."""
    mentors_table = op.create_table(
        'mentors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('expertise', sa.String(length=100), nullable=False),
        sa.Column('location', sa.String(length=100), nullable=False, server_default='Bayelsa'),
        sa.Column('bio', sa.Text(), nullable=True),
        sa.Column('rate_ngn', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=True,
        ),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_mentors_id'), 'mentors', ['id'], unique=False)
    op.create_index(op.f('ix_mentors_expertise'), 'mentors', ['expertise'], unique=False)

    # Seed initial mentor roster
    op.bulk_insert(mentors_table, _SEED_MENTORS)


def downgrade() -> None:
    """Drop mentors table."""
    op.drop_index(op.f('ix_mentors_expertise'), table_name='mentors')
    op.drop_index(op.f('ix_mentors_id'), table_name='mentors')
    op.drop_table('mentors')
