from urllib import response
from app.core.security import create_access_token
from fastapi.testclient import TestClient
from app.main import app
import uuid

client = TestClient(app)


def test_insufficient_funds():
    # Arrange: Create a token for Account ID 1
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 1, "recipient_id": 2, "amount": 999999.0}

    # Act: Send the HTTP request
    response = client.post("/wallet/transfer", json=payload, headers=headers)

    # Assert: Check HTTP status and error detail
    assert response.status_code == 400
    assert response.json()["detail"] == "Not enough money to send"


def test_happy_path_transfer_funds():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 1, "recipient_id": 2, "amount": 50.0}

    # Act
    response = client.post("/wallet/transfer", json=payload, headers=headers)
    sender_wallet = client.get("/wallet/me", headers=headers)

    # Assert
    assert response.status_code == 200
    assert response.json()["new_balance"] == sender_wallet.json()["balance"]

    # Arrange Post test: Give back the 50.0 to the sender so that the next test will work
    token = create_access_token(data={"sub": "2"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 2, "recipient_id": 1, "amount": 50.0}

    # Act Post test
    response2 = client.post("/wallet/transfer", json=payload, headers=headers)
    recipient_wallet = client.get("/wallet/me", headers=headers)

    # Assert Post test
    assert response2.status_code == 200
    assert response2.json()["new_balance"] == recipient_wallet.json()["balance"]


def test_self_transfer():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 1, "recipient_id": 1, "amount": 10.0}

    # Act
    response = client.post("/wallet/transfer", json=payload, headers=headers)

    # Assert
    assert response.status_code == 422
    assert response.json()["detail"] == "Cannot send money to yourself"


def test_missing_recipient():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 1, "recipient_id": 9999, "amount": 10.0}

    # Act
    response = client.post("/wallet/transfer", json=payload, headers=headers)

    # Assert
    assert response.status_code == 404
    assert response.json()["detail"] == "Account not found"


def test_missing_idempotency_key():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {"Authorization": f"Bearer {token}"}
    payload = {"sender_id": 1, "recipient_id": 2, "amount": 10.0}

    # Act
    response = client.post("/wallet/transfer", json=payload, headers=headers)

    # Assert
    assert response.status_code == 400
    assert response.json()["detail"] == "Idempotency key not provided"


def test_idempotency_replay():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": f"test-key-{uuid.uuid4()}",
    }
    payload = {"sender_id": 1, "recipient_id": 2, "amount": 10.0}

    # Act
    response = client.post("/wallet/transfer", json=payload, headers=headers)
    response2 = client.post("/wallet/transfer", json=payload, headers=headers)

    # Assert
    assert response.json() == response2.json()
    assert response.json()["new_balance"] == response2.json()["new_balance"]
