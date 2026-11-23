from datetime import timezone, datetime
from app.models.enums import PersonaTypes
from sqlmodel import SQLModel, Field, UniqueConstraint


class InventoryPersona(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("account_id", "persona"),)
    id: int | None = Field(default=None, primary_key=True)
    account_id: int = Field(foreign_key="accounttable.id")
    persona: PersonaTypes
    unlocked_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
