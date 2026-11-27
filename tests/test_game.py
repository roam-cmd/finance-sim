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
    response = client.post("/games", json=payload, headers=headers)

    # Assert
    assert response.status_code == 201
    assert len(response.json()["players"]) == 4
    assert len(response.json()["board"]) == 81
    assert response.json()["players"][0]["account_id"] == 1
    for i in range(3):
        assert response.json()["players"][i + 1]["account_id"] is None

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
    response = client.post("/games", json=payload, headers=headers)

    ## All Possible Payloads
    player = response.json()["players"][0]
    board = response.json()["board"]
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
    response_too_far = client.post(f"/games/{response.json()["id"]}/actions", json=payload_too_far, headers=headers)
    response_unsteppable = client.post(f"/games/{response.json()["id"]}/actions", json=payload_unsteppable, headers=headers)
    response_valid_one_move = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)
    response_second_move_immediately = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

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
    response = client.post("/games", json=payload, headers=headers)

    ## After a valid move
    board = response.json()["board"]

    player = response.json()["players"][0]

    px, py = player["x"], player["y"]

    valid_one_step = one_valid_move_helper(board, px, py)

    payload_valid_one_step = {"target_x": valid_one_step["x"], "target_y": valid_one_step["y"]}
    response_valid_one_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    bot_before = response.json()["players"][1]

    # Act
    response_advance = client.post(f"/games/{response.json()["id"]}/advance", json={}, headers=headers)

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
    response = client.post("/games", json=payload, headers=headers)

    ## After a valid move by valid player
    payload_valid_one_step = {"target_x": 1, "target_y": 0}
    response_valid_one_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    # Act
    response_action = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers_outsider)
    response_advance = client.post(f"/games/{response.json()["id"]}/advance", json={}, headers=headers_outsider)

    # Assert
    assert response_action.status_code == 403
    assert response_advance.status_code == 403