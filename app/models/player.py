from sqlmodel import Field, SQLModel
from app.models.enums import PersonaTypes


class Player(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    game_id: int = Field(foreign_key="gamesession.id")
    account_id: int | None = Field(default=None, foreign_key="accounttable.id")
    x: int = Field(default=0)
    y: int = Field(default=0)
    cash: float = Field(default=100.0)
    debt: float = Field(default=0.0)
    net_worth: float = Field(default=0.0)
    persona: PersonaTypes = Field(default=PersonaTypes.FRESH_GRADUATE)
    bankrupt: bool = Field(default=False)
    income_bonus: float = Field(default=0.0)
