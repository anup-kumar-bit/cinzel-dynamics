"""per-page SEO settings for routes and blog posts

Revision ID: 0009
Revises: 0008
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = '0009'
down_revision = '0008'
branch_labels = None
depends_on = None


def upgrade() -> None:
    for table in ('routes', 'blog_posts'):
        op.add_column(table, sa.Column('seo', JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")))


def downgrade() -> None:
    for table in ('routes', 'blog_posts'):
        op.drop_column(table, 'seo')
