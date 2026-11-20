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

    board = generate_board()

    return GameSessionResponse(
        id=game.id,
        status=GameStatus.ACTIVE,
        current_round=game.current_round,
        max_rounds=game.max_rounds,
        current_player_index=game.current_player_index,
        players=all_players,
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
