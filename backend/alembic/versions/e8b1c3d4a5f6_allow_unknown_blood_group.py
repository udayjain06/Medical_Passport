"""Allow an explicitly unknown blood group."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import context, op

revision: str = "e8b1c3d4a5f6"
down_revision: str | None = "c4518d2a73f0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # SQLite does not enforce VARCHAR lengths, so no table rebuild is needed.
    if op.get_bind().dialect.name != "sqlite":
        op.alter_column(
            "patient_profiles",
            "blood_group",
            existing_type=sa.String(3),
            type_=sa.String(7),
            existing_nullable=True,
        )


def downgrade() -> None:
    if context.is_offline_mode():
        raise RuntimeError("Downgrade requires an online check for values longer than 3 characters")
    connection = op.get_bind()
    has_long_values = connection.execute(
        sa.text("SELECT 1 FROM patient_profiles WHERE length(blood_group) > 3 LIMIT 1")
    ).first()
    if has_long_values:
        raise RuntimeError("Cannot shrink blood_group while values longer than 3 characters exist")
    if connection.dialect.name != "sqlite":
        op.alter_column(
            "patient_profiles",
            "blood_group",
            existing_type=sa.String(7),
            type_=sa.String(3),
            existing_nullable=True,
        )
