from app.models.player import Player
from app.models.game_session import GameSession
from app.core.database import engine
from sqlmodel import Session, select
from app.schemas.game import Tile
from app.main import app
from fastapi.testclient import TestClient
from urllib import response
from app.core.security import create_access_token

client = TestClient(app)

def test_create_game_happy_path():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
    }
    payload = {"persona": "fresh_graduate", "total_players": 4}
    
    # Act
    game_create_response = client.post("/games", json=payload, headers=headers)

    # Assert
    assert game_create_response.status_code == 201
    assert len(game_create_response.json()["players"]) == 4
    assert len(game_create_response.json()["board"]) == 81
    assert game_create_response.json()["players"][0]["account_id"] == 1
    for i in range(3):
        assert game_create_response.json()["players"][i + 1]["account_id"] is None

def test_create_game_unowned_persona():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }
    payload = {"persona": "family", "total_players": 2}

    # Act
    response = client.post("/games", json=payload, headers=headers)

    # Assert
    assert response.status_code == 403

def one_valid_move_helper(board: list[Tile], px: int, py: int):
    valid_one_step = next(
        t for t in board
        if not t["is_landmark"] and max(abs(t["x"] - px), abs(t["y"] - py))
        == 1
    )

    return valid_one_step

def test_player_action_movement_and_guards():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
    }
    
    ## Create Game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    ## All Possible Payloads
    player = game_create_response.json()["players"][0]
    board = game_create_response.json()["board"]
    px, py = player["x"], player["y"]

    too_far_tile = next(
        t for t in board
        if not t["is_landmark"] and max(abs(t["x"] - px), abs(t["y"] - py))
        > 1
    )
    payload_too_far = {"target_x": too_far_tile["x"], "target_y": too_far_tile["y"]}

    unsteppable_tile = next(
        t for t in board
        if t["is_landmark"] and max(abs(t["x"] - px), abs(t["y"] - py))
        == 1
    )
    payload_unsteppable = {"target_x": unsteppable_tile["x"], "target_y": unsteppable_tile["y"]}
    
    valid_tile = one_valid_move_helper(board, px, py)
    payload_valid_one_step = {"target_x": valid_tile["x"], "target_y": valid_tile["y"]}
    
    # Act
    response_too_far = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_too_far, headers=headers)
    response_unsteppable = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_unsteppable, headers=headers)
    response_valid_one_move = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)
    response_second_move_immediately = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    # Assert
    assert response_too_far.status_code == 400
    assert response_unsteppable.status_code == 400
    assert response_valid_one_move.status_code == 200
    assert response_second_move_immediately.status_code == 409

    assert response_valid_one_move.json()["player"]["x"] == valid_tile["x"]
    assert response_valid_one_move.json()["player"]["y"] == valid_tile["y"]

    assert response_valid_one_move.json()["district"] == valid_tile["district"]


def test_advance_game_turn_and_financials():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }

    ## Create Game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    ## After a valid move
    board = game_create_response.json()["board"]

    player = game_create_response.json()["players"][0]

    px, py = player["x"], player["y"]

    valid_one_step = one_valid_move_helper(board, px, py)

    payload_valid_one_step = {"target_x": valid_one_step["x"], "target_y": valid_one_step["y"]}
    response_valid_one_step = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    bot_before = game_create_response.json()["players"][1]

    # Act
    response_advance = client.post(f"/games/{game_create_response.json()["id"]}/advance", json={}, headers=headers)

    # Assert
    bot_after = response_advance.json()["players"][1]

    assert response_advance.status_code == 200
    assert response_advance.json()["current_player_index"] == 0
    assert bot_after["x"] != bot_before["x"] or bot_after["y"] != bot_before["y"] 

    before = response_valid_one_step.json()["player"]
    after = response_advance.json()["players"][0]
    FLAT_RATE = 1.02

    assert after["cash"] == before["cash"] + 1500.0 + before["income_bonus"]
    assert after["debt"] == before["debt"] * FLAT_RATE
    assert after["net_worth"] == after["cash"] - after["debt"]
    

def test_outsider_cannot_act_or_advance():
    # Arrange
    ## Included Player
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }
    ## Outsider
    token_outsider = create_access_token(data={"sub": "2"})
    headers_outsider = {
        "Authorization": f"Bearer {token_outsider}"
    }

    ## Create Game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    ## After a valid move by valid player
    board = game_create_response.json()["board"]
    player = game_create_response.json()["players"][0]
    px, py = player["x"], player["y"]
    valid_tile = one_valid_move_helper(board, px, py)
    payload_valid_one_step = {"target_x": valid_tile["x"], "target_y": valid_tile["y"]}
    response_valid_one_step = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    # Act
    response_action = client.post(f"/games/{game_create_response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers_outsider)
    response_advance = client.post(f"/games/{game_create_response.json()["id"]}/advance", json={}, headers=headers_outsider)

    # Assert
    assert response_action.status_code == 403
    assert response_advance.status_code == 403


def set_game_20_rounds(game_id: int):
    with Session(engine) as session:
        game = session.get(GameSession, game_id)
        game.current_round = 20 # Fast forward
        game.has_moved = True # Human takes their step
        
        session.add(game)
        session.commit()


def test_double_win_trigger():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Create a game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    before_wallet = client.get("/wallet/me", headers=headers)
    
    # Act
    game_id = game_create_response.json()["id"]

    set_game_20_rounds(game_id)

    # Valid advance to game completion
    first_response = client.post(f"/games/{game_id}/advance", headers=headers)
    after_wallet = client.get("/wallet/me", headers=headers)

    # Trying to quit on a completed game
    quit_game_response = client.post(f"/games/{game_id}/quit", headers=headers)

    # Invalid advance on an already finished game
    second_response = client.post(f"/games/{game_id}/advance", headers=headers)
    after_second_wallet = client.get("/wallet/me", headers=headers)

    human_player = next((p for p in first_response.json()["players"] if p["account_id"] is not None), None)

    delta_balance = after_wallet.json()["balance"] - before_wallet.json()["balance"] 

    # Assert
    assert first_response.status_code == 200
    assert first_response.json()["status"] == "completed"

    expected_reward = 0.0

    if human_player["id"] == first_response.json()["winner_id"]:
        expected_reward = 500.0
    else:
        expected_reward = 100.0

    assert delta_balance == expected_reward

    assert second_response.status_code == 409
    assert after_second_wallet.json()["balance"] == after_wallet.json()["balance"]
    
    assert quit_game_response.status_code == 409


def test_quit_game():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }

    ## Outsider
    token_outsider = create_access_token(data={"sub": "2"})
    headers_outsider = {
        "Authorization": f"Bearer {token_outsider}"
    }

    ## Act

    # Wallet player
    before_wallet_player1 = client.get("/wallet/me", headers=headers)

    # Create a game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    # See if outside can quit player's current game (active)
    outside_quitting_in_response = client.post(f"/games/{game_create_response.json()["id"]}/quit", headers=headers_outsider)

    # The actual player quitting
    quit_game_response = client.post(f"/games/{game_create_response.json()["id"]}/quit", headers=headers)
    after_wallet = client.get("/wallet/me", headers=headers)

    # The actual player quitting the second time
    quit_game_second_response = client.post(f"/games/{game_create_response.json()["id"]}/quit", headers=headers)

    ## Assert
    assert quit_game_response.status_code == 200
    assert quit_game_response.json()["status"] == "abandoned"
    assert before_wallet_player1.json()["balance"] == after_wallet.json()["balance"]
    assert quit_game_second_response.status_code == 409

    # outside qutting player's game assert
    assert outside_quitting_in_response.status_code == 403
    

def test_fog_of_war():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Create game
    payload = {"persona": "fresh_graduate", "total_players": 2}
    game_create_response = client.post("/games", json=payload, headers=headers)

    # Act
    get_game_response = client.get(f"/games/{game_create_response.json()["id"]}", headers=headers)

    board = get_game_response.json()["board"]

    # Get human player
    human_player = next((p for p in get_game_response.json()["players"] if p["account_id"] is not None), None)
    x, y = human_player["x"], human_player["y"]

    # Find the an event tile
    event_tile = next(t for t in board if t["has_event"])

    with Session(engine) as session:
        player_in_db = session.exec(select(Player).where(
            Player.game_id == game_create_response.json()["id"],
            Player.account_id == 1
        )).first()
        player_in_db.x = event_tile["x"]
        player_in_db.y = event_tile["y"]

        session.add(player_in_db)
        session.commit()


    # Assert 
    hidden_event: int = 0
    revealed_event: int = 0
    for tile in board:
        distance = max(abs(tile["x"] - human_player["x"]), abs(tile["y"] - human_player["y"]))

        if distance > 1:
            assert tile["event_type"] is None
            if tile["has_event"]:
                hidden_event += 1
        elif distance <= 1 and tile["has_event"]:
            assert tile["event_type"] is not None
            revealed_event += 1
        elif distance <= 1 and tile["has_event"] is False:
            assert tile["event_type"] is None

    assert revealed_event >= 1
    assert hidden_event >= 1