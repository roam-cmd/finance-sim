from app.schemas.game import PlayerActionRequest, PlayerActionResponse
from app.core.limiter import limiter
from app.services import game as game_services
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
@limiter.limit("5/minute")
def create_game_with_bots(
    request: Request,
    game_in: GameCreate,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    game = game_services.create_game_with_bots(session, game_in, current_user)

    return game


@router.get(
    "/active", response_model=GameSessionResponse | None, status_code=status.HTTP_200_OK
)
@limiter.limit("60/minute")
def get_active_game_for_user(request: Request, session: Session = Depends(get_session), current_user: AccountTable = Depends(get_current_user)):
    return game_services.get_active_game_for_user(session, current_user)


@router.get(
    "/{game_id}", response_model=GameSessionResponse, status_code=status.HTTP_200_OK
)
@limiter.limit("60/minute")
def get_game_session_with_id(
    request: Request,
    game_id: int,
    current_user: AccountTable = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    return game_services.get_game_session_with_id(session=session, game_id=game_id, current_user=current_user)


@router.post(
    "/{game_id}/actions",
    response_model=PlayerActionResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("60/minute")
def execute_player_action(
    request: Request,
    game_id: int,
    action_in: PlayerActionRequest,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    return game_services.execute_player_action(session, game_id, action_in, current_user)

@router.post(
    "/{game_id}/advance", response_model=GameSessionResponse, status_code=status.HTTP_200_OK
)
@limiter.limit("60/minute")
def advance_game(
    request: Request,
    game_id: int,
    current_user: AccountTable = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    return game_services.advance_game(session, game_id, current_user)


@router.post("/{game_id}/quit", response_model=GameSessionResponse, status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")
def quit_game(
    request: Request,
    game_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user)
):
    return game_services.quit_game(session, game_id, current_user)

