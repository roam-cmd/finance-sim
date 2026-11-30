from app.services.wallet import get_wallet_by_account_id
from app.models import WalletTable
from app.services.events import DISTRICT_LAYOUT, DISTRICT_EVENT_POOLS, resolve_tile_event
import random
from app.schemas.game import PlayerActionRequest, PlayerActionResponse, MarketExpenseEvent, UniversityEvent, ExplanationPanel, BankLoanEvent, ResidentialRentEvent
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


FLAT_RATE = 1.02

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


def spawn_helper(target_district: DistrictTypes, board: list[Tile]):
    safe_tiles = [
        t for t in board 
        if t.district == target_district and not t.is_landmark and not t.has_event
    ]

    return random.choice(safe_tiles)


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

    board = generate_board(get_board_seed(game), set(game.consumed_tiles))

    spawn_district = random.sample(list(DistrictTypes), k=game_in.total_players)

    player_spawn = spawn_helper(spawn_district[0], board)

    player_stat = PERSONA_STARTING_STATS[game_in.persona]

    player = Player(
        game_id=game.id,
        account_id=current_user.id,
        persona=game_in.persona,
        x=player_spawn.x,
        y=player_spawn.y,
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
        bot_spawn = spawn_helper(spawn_district[i], board)
        bot = Player(
            game_id=game.id, account_id=None, persona=bot_persona, x=bot_spawn.x, y=bot_spawn.y, **bot_stat
        )
        session.add(bot)
        all_players.append(bot)

    session.commit()
    session.refresh(game)

    # Everything in Players is fully refresh
    players = session.exec(select(Player).where(Player.game_id == game.id)).all()

    return GameSessionResponse(
        id=game.id,
        status=GameStatus.ACTIVE,
        current_round=game.current_round,
        max_rounds=game.max_rounds,
        current_player_index=game.current_player_index,
        players=players,
        board=mask_board_for_player(board, player),
    )


def get_board_seed(game: GameSession):
    epoch = (game.current_round - 1) // 5

    return game.id + epoch * 10000


def generate_board(seed: int, consumed_tiles: set[str] | None = None):
    # seed is the game ID
    rng = random.Random(seed)

    tiles: list[Tile] = []

    # Build the District Layout: Starting from Top-left District
    for row in range(3):
        for col in range(3):
            base_x = col * 3
            base_y = row * 3

            district = DISTRICT_LAYOUT[row][col]

            # Build the Perimeter
            perimeter = []
            for dy in range(3):
                for dx in range(3):
                    if dy == 1 and dx == 1:
                        continue
                    
                    perimeter.append((base_x + dx, base_y + dy))

            # Build the Tiles with Events: Starting from the Top-left most
            pool = DISTRICT_EVENT_POOLS.get(district, [])

            # Pick 2-4 tiles and corresponding events
            num_events = min(rng.randint(2, 4), len(pool))
            chosen_tiles = rng.sample(perimeter, k=num_events)
            chosen_events = rng.sample(pool, k=num_events)

            # Map each chosen tile to a corresponding event
            tile_event_map = dict(zip(chosen_tiles, chosen_events))
            for dy in range(3):
                for dx in range(3):
                    x = base_x + dx
                    y = base_y + dy
                    is_center = (dx == 1 and dy == 1)

                    tile_event = tile_event_map.get((x, y))

                    if consumed_tiles is not None and f"{x},{y}" in consumed_tiles:
                        tile_event = None

                    tiles.append(
                        Tile(
                            x=x,
                            y=y,
                            district=district,
                            is_landmark=is_center,
                            has_event=(tile_event is not None),
                            event_type=tile_event
                        )
                    )                

    return tiles


def get_active_game_for_user(session: Session, current_user: AccountTable):
    latest_active_game = session.exec(select(GameSession).join(
        Player, Player.game_id == GameSession.id
    ).where(
        GameSession.status == GameStatus.ACTIVE,
        Player.account_id == current_user.id
    ).order_by(GameSession.id.desc())).first()

    if not latest_active_game:
        return None

    return get_game_session_with_id(session, latest_active_game.id, current_user)


def get_game_session_with_id(session: Session, game_id: int, current_user: AccountTable):
    current_game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not current_game:
        raise AppError("Game session not found", status_code=404)

    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    board = generate_board(get_board_seed(current_game), set(current_game.consumed_tiles))

    human_player = next((p for p in players if p.account_id == current_user.id), None)

    if not human_player:
        raise AppError("Human player not found", status_code=403)

    return GameSessionResponse(
        players=players, board=mask_board_for_player(board, human_player), **current_game.model_dump()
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

    players = session.exec(
        select(Player).where(Player.game_id == game_id).order_by(Player.id)
    ).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    active_player = players[game.current_player_index]

    if active_player.account_id != current_user.id:
        raise AppError("It is not your turn", status_code=403)

    if game.has_moved is True:
        raise AppError("You already moved", status_code=409)

    x_delta = abs(action_in.target_x - active_player.x)
    y_delta = abs(action_in.target_y - active_player.y)

    if max(x_delta, y_delta) != 1:
        raise AppError(
            "Invalid movement: must move one step", status_code=400
        )

    if action_in.target_x % 3 == 1 and action_in.target_y % 3 == 1:
        raise AppError("Cannot step on the District Landmark", status_code=400)

    district = DISTRICT_LAYOUT[action_in.target_y // 3][action_in.target_x // 3]

    active_player.x = action_in.target_x
    active_player.y = action_in.target_y

    board = generate_board(get_board_seed(game), set(game.consumed_tiles))

    destination_tile = next((t for t in board if t.x == action_in.target_x and t.y == action_in.target_y), None)

    event = None
    if destination_tile and destination_tile.has_event and destination_tile.event_type:
        coord = f"{destination_tile.x},{destination_tile.y}"

        if coord not in game.consumed_tiles:
            game.consumed_tiles = [*game.consumed_tiles, coord]
        
        event = resolve_tile_event(destination_tile.event_type, active_player)
        if event:
            active_player.cash += event.cash_delta
            active_player.debt += event.debt_delta
            active_player.income_bonus += event.income_delta
            active_player.net_worth = active_player.cash - active_player.debt

    game.has_moved = True
    
    session.add_all([active_player, game])
    session.commit()
    session.refresh(active_player)

    return PlayerActionResponse(
        player=active_player,
        event=event,
        district=district
    )


def advance_game(session: Session, game_id: int, current_user: AccountTable):
    game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not game:
        raise AppError("Game session does not exist", status_code=404)

    if game.status != GameStatus.ACTIVE:
        raise AppError("Game is finished", status_code=409)

    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    if not any(p.account_id == current_user.id for p in players):
        raise AppError("You are not a participant in this game", status_code=403)

    active_player = players[game.current_player_index]

    if active_player.account_id is not None and active_player.account_id != current_user.id:
        raise AppError("It is not your turn", status_code=403)

    if not game.has_moved:
        raise AppError("You haven't move yet", status_code=400)

    game.has_moved = False

    game.current_player_index = (game.current_player_index + 1) % len(players)

    if game.current_player_index == 0:
        game.current_round += 1
    
        if (game.current_round - 1) % 5 == 0:
            game.consumed_tiles = list({f"{p.x},{p.y}" for p in players if not p.bankrupt})

    active_player.cash += get_persona_income(active_player.persona) + active_player.income_bonus

    if active_player.debt > 0:
        active_player.debt *= FLAT_RATE

    active_player.net_worth = active_player.cash - active_player.debt

    for player in players:
        if player.cash < 0 and player.net_worth < 0:
            player.bankrupt = True

        session.add(player)
    
    board = generate_board(get_board_seed(game), set(game.consumed_tiles))

    check_win_conditions(game, players)

    while game.status == GameStatus.ACTIVE and players[game.current_player_index].account_id is None:
        bot = players[game.current_player_index]

        if not bot.bankrupt:
            run_bot_helper(bot, board, game)
            if bot.cash < 0 and bot.net_worth < 0:
                bot.bankrupt = True
            session.add(bot)

        # Advance to the next turn player
        game.current_player_index = (game.current_player_index + 1) % len(players)

        if game.current_player_index == 0:
            game.current_round += 1

            if (game.current_round - 1) % 5 == 0:
                game.consumed_tiles = list({f"{p.x},{p.y}" for p in players if not p.bankrupt})

        check_win_conditions(game, players)

    if game.status == GameStatus.COMPLETED:
        human_game_player = next((p for p in players if p.account_id is not None), None)

        wallet = None
        if human_game_player:
            wallet = get_wallet_by_account_id(session, human_game_player.account_id)

        if wallet:
            if human_game_player.id == game.winner_id:
                wallet.balance += 500.0
            else:
                wallet.balance += 100.0

            session.add(wallet)

    session.add(game)
    session.commit()
    session.refresh(game)

    board = generate_board(get_board_seed(game), set(game.consumed_tiles))
    
    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    human_player = next((p for p in players if p.account_id is not None), None)

    return GameSessionResponse(
        players=players,
        board=mask_board_for_player(board, human_player),
        **game.model_dump(),
    )


def get_persona_income(persona: PersonaTypes):
    if persona == PersonaTypes.FREELANCER:
        return float(random.randint(500, 4500))
    if persona == PersonaTypes.FAMILY:
        return 3500.0
    if persona == PersonaTypes.FRESH_GRADUATE:
        return 1500.0
    if persona == PersonaTypes.DEBT_SURVIVOR:
        return 1800.0


def run_bot_helper(bot: Player, board: list[Tile], game: GameSession):
    valid_moves = []

    for dx in range(-1, 2):
        for dy in range(-1, 2):
            # Skip standing still
            if dx == 0 and dy == 0:
                continue

            # Skip out of bounds negative steps
            if not (0 <= bot.x + dx <= 8) or not (0 <= bot.y + dy <= 8):
                continue

            # Skip landmarks
            if (bot.x + dx) % 3 == 1 and (bot.y + dy) % 3 == 1:
                continue

            valid_moves.append((bot.x + dx, bot.y + dy))
    
    bot_moves = random.choice(valid_moves)

    bot.x = bot_moves[0]
    bot.y = bot_moves[1]

    event = None
    destination_bot_tile = next((t for t in board if t.x == bot.x and t.y == bot.y), None)
    if destination_bot_tile.has_event and destination_bot_tile.event_type:
        coord = f"{destination_bot_tile.x},{destination_bot_tile.y}"

        event = resolve_tile_event(destination_bot_tile.event_type, bot)
        if event:
            bot.cash += event.cash_delta
            bot.debt += event.debt_delta
            bot.income_bonus += event.income_delta

        if coord not in game.consumed_tiles:
            game.consumed_tiles = [*game.consumed_tiles, coord]
            destination_bot_tile.has_event = False
            destination_bot_tile.event_type = None
            
    bot.cash += get_persona_income(bot.persona) + bot.income_bonus
    
    if bot.debt > 0:
        bot.debt *= FLAT_RATE
    
    bot.net_worth = bot.cash - bot.debt

    return bot


def check_win_conditions(game: GameSession, players: list[Player]):
    survivors = [p for p in players if not p.bankrupt]

    if len(survivors) == 1:
        game.status = GameStatus.COMPLETED
        game.winner_id = survivors[0].id
    elif len(survivors) == 0:
        game.status = GameStatus.COMPLETED
        game.winner_id = None
    elif game.current_round > game.max_rounds:
        game.status = GameStatus.COMPLETED
        winner = max(survivors, key=lambda p: p.net_worth)
        game.winner_id = winner.id

    return game


def quit_game(session: Session, game_id: int, current_user: AccountTable):
    game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not game:
        raise AppError("Game does not exist", status_code=404)

    if game.status != GameStatus.ACTIVE:
        raise AppError("Game already finished", status_code=409)

    board = generate_board(get_board_seed(game), set(game.consumed_tiles))

    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    if not any(p.account_id == current_user.id for p in players):
        raise AppError("You are not part of this game", status_code=403)

    game.status = GameStatus.ABANDONED

    session.add(game)
    session.commit()
    session.refresh(game)

    return GameSessionResponse(
        board=board,
        players=players,
        **game.model_dump()
    )


def mask_board_for_player(board: list[Tile], player: Player):
    if not player:
        return board

    masked = []
    for tile in board:
        distance = max(abs(tile.x - player.x), abs(tile.y - player.y))

        if distance > 1:
            masked.append(tile.model_copy(update={"event_type": None}))
        else:
            masked.append(tile)

    return masked

