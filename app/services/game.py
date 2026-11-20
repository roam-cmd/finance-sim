from app.schemas.game import PlayerActionRequest
from app.schemas.game import GameSessionResponse
from app.schemas.game import Tile
from app.models.enums import DistrictTypes
from app.models.enums import GameStatus
from app.models.enums import PersonaTypes
from app.models.player import Player
from app.models.game_session import GameSession
from app.core.exception import AppError
from app.models.inventory_persona import InventoryPersona
from app.models.account import AccountTable
from app.schemas.game import GameCreate
from sqlmodel import Session, select


PERSONA_STARTING_STATS: dict[PersonaTypes, dict[str, float]] = {
    PersonaTypes.FRESH_GRADUATE: {
        "cash": 100.0,
        "debt": 20000.0,
        "net_worth": -19900.0,
    },
    PersonaTypes.FAMILY: {
        "cash": 15000.0,
        "debt": 150000.0,
        "net_worth": -135000.0,
    },
    PersonaTypes.FREELANCER: {
        "cash": 2500.0,
        "debt": 5000.0,
        "net_worth": -2500.0,
    },
    PersonaTypes.DEBT_SURVIVOR: {
        "cash": 50.0,
        "debt": 65000.0,
        "net_worth": -64950.0,
    },
}


DISTRICT_LAYOUT: list[list[DistrictTypes]] = [
    [DistrictTypes.UNIVERSITY, DistrictTypes.RESIDENTIAL, DistrictTypes.BANK],
    [DistrictTypes.MARKET, DistrictTypes.CITY_CENTER, DistrictTypes.OFFICE],
    [DistrictTypes.SLUMS, DistrictTypes.HOSPITAL, DistrictTypes.INVESTMENT],
]


def create_game_with_bots(
    session: Session, game_in: GameCreate, current_user: AccountTable
):
    unlocked_persona = session.exec(
        select(InventoryPersona).where(
            InventoryPersona.account_id == current_user.id,
            InventoryPersona.persona == game_in.persona,
        )
    ).first()

    if not unlocked_persona:
        raise AppError("You do not own this persona", status_code=403)

    game = GameSession(status=GameStatus.ACTIVE, current_round=1, max_rounds=20)
    session.add(game)
    session.flush()

    player_stat = PERSONA_STARTING_STATS[game_in.persona]

    player = Player(
        game_id=game.id,
        account_id=current_user.id,
        persona=game_in.persona,
        x=0,
        y=0,
        **player_stat
    )
    session.add(player)

    # List all players
    all_players: list[Player] = [player]

    # The game does not allow two or more players having the same persona, at least for now.
    other_personas = [p for p in PersonaTypes if p != game_in.persona]

    # No account_id for bots
    for i in range(1, game_in.total_players):
        bot_persona = other_personas[(i - 1) % len(other_personas)]
        bot_stat = PERSONA_STARTING_STATS[bot_persona]
        bot = Player(
            game_id=game.id, account_id=None, persona=bot_persona, x=0, y=0, **bot_stat
        )
        session.add(bot)
        all_players.append(bot)

    session.commit()
    session.refresh(game)

    # Everything in Players is fully refresh
    players = session.exec(select(Player).where(Player.game_id == game.id)).all()

    board = generate_board()

    return GameSessionResponse(
        id=game.id,
        status=GameStatus.ACTIVE,
        current_round=game.current_round,
        max_rounds=game.max_rounds,
        current_player_index=game.current_player_index,
        players=players,
        board=board,
    )


def generate_board():
    tiles: list[Tile] = []
    for x in range(9):
        for y in range(9):
            x_val = x // 3
            y_val = y // 3
            tiles.append(Tile(x=x, y=y, district=DISTRICT_LAYOUT[y_val][x_val]))

    return tiles


def get_game_session_with_id(session: Session, id: int):
    current_game = session.exec(select(GameSession).where(GameSession.id == id)).first()

    if not current_game:
        raise AppError("Game session not found", status_code=404)

    players = session.exec(select(Player).where(Player.game_id == id)).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    board = generate_board()

    return GameSessionResponse(
        players=players, board=board, **current_game.model_dump()
    )


def execute_player_action(
    session: Session,
    game_id: int,
    action_in: PlayerActionRequest,
    current_user: AccountTable,
):
    game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not game:
        raise AppError("Game session not found", status_code=404)

    if game.status != GameStatus.ACTIVE:
        raise AppError("Game already finished", status_code=409)

    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    active_player = players[game.current_player_index]

    if active_player.account_id != current_user.id:
        raise AppError("It is not your turn", status_code=403)

    x_delta = abs(action_in.target_x - active_player.x)
    y_delta = abs(action_in.target_y - active_player.y)

    if (y_delta > 2 or x_delta > 2) or (y_delta < 0 or x_delta < 0):
        raise AppError("Invalid movement", status_code=400)

    district = DISTRICT_LAYOUT[action_in.target_y // 3][action_in.target_x // 3]
