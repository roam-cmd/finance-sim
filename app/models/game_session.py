from sqlalchemy import Column, JSON
from datetime import datetime, timezone
from app.models.enums import GameStatus
from sqlmodel import SQLModel, Field


class GameSession(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    status: GameStatus = Field(default=GameStatus.PENDING)
    current_round: int = Field(default=1)
    max_rounds: int = Field(default=20)
    current_player_index: int = Field(default=0)
    winner_id: int | None = Field(default=None)
    has_moved: bool = Field(default=False)
    consumed_tiles: list[str] = Field(
        default_factory=list,
        sa_column=Column(JSON, nullable=False, server_default="[]")
    )
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
  