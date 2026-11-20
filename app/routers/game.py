from app.services.game import create_game_with_bots
from app.core.security import get_current_user
from app.models.account import AccountTable
from app.core.database import get_session
from app.schemas.game import GameCreate, GameSessionResponse
from fastapi import APIRouter, Depends, status, Request
from sqlmodel import Session

router = APIRouter()


@router.post(
    "/", response_model=GameSessionResponse, status_code=status.HTTP_201_CREATED
)
def CreateGameWithBots(
    request: Request,
    game_in: GameCreate,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    game = create_game_with_bots(session, game_in, current_user)

    return game
