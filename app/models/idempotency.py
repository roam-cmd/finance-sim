from datetime import timezone
from datetime import datetime
from sqlalchemy import Text
from sqlmodel import SQLModel, Field


class IdempotencyRecord(SQLModel, table=True):
    key: str = Field(primary_key=True)
    account_id: int = Field(foreign_key="accounttable.id")
    status_code: int = Field(ge=100, le=599)
    response_body: str = Field(sa_type=Text)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
