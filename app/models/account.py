from sqlmodel import SQLModel, Field


class AccountTable(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str
    email: str
    age: int
    hashed_password: str
    has_seen_tutorial: bool = Field(default=False)
