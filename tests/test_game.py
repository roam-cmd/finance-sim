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
    payload_too_far = {"target_x": 5, "target_y": 5}
    payload_unsteppable = {"target_x": 1, "target_y": 1}
    payload_valid_two_step = {"target_x": 2, "target_y": 0}
    payload_valid_one_step = {"target_x": 1, "target_y": 0}
    
    # Act
    response_too_far = client.post(f"/games/{response.json()["id"]}/actions", json=payload_too_far, headers=headers)
    response_unsteppable = client.post(f"/games/{response.json()["id"]}/actions", json=payload_unsteppable, headers=headers)
    response_valid_two_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_two_step, headers=headers)
    response_valid_one_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_one_step, headers=headers)

    # Assert
    assert response_too_far.status_code == 400
    assert response_unsteppable.status_code == 400
    assert response_valid_two_step.status_code == 200
    assert response_valid_one_step.status_code == 200

    assert response_valid_two_step.json()["player"]["x"] == 2
    assert response_valid_two_step.json()["player"]["y"] == 0
    assert response_valid_one_step.json()["player"]["x"] == 1
    assert response_valid_one_step.json()["player"]["y"] == 0

    assert response_valid_two_step.json()["district"] == "university"
    assert response_valid_one_step.json()["district"] == "university"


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
    payload_valid_two_step = {"target_x": 2, "target_y": 0}
    response_valid_two_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_two_step, headers=headers)

    # Act
    response_advance = client.post(f"/games/{response.json()["id"]}/advance", json={}, headers=headers)

    # Assert
    bot = response_advance.json()["players"][1]

    assert response_advance.status_code == 200
    assert response_advance.json()["current_player_index"] == 0
    assert bot["x"] != 0 or bot ["y"] != 0 

    before = response_valid_two_step.json()["player"]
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
    payload_valid_two_step = {"target_x": 2, "target_y": 0}
    response_valid_two_step = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_two_step, headers=headers)

    # Act
    response_action = client.post(f"/games/{response.json()["id"]}/actions", json=payload_valid_two_step, headers=headers_outsider)
    response_advance = client.post(f"/games/{response.json()["id"]}/advance", json={}, headers=headers_outsider)

    # Assert
    assert response_action.status_code == 403
    assert response_advance.status_code == 403