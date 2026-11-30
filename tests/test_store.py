from uuid import uuid4
from app.models.enums import PersonaTypes
from app.models.wallet import WalletTable
from app.schemas.account import AccountCreate
from app.services.account import create_account
from app.services.store import PERSONAS_PRICE
from app.models.inventory_persona import InventoryPersona
from app.core.database import engine
from sqlmodel import Session, select
from app.main import app
from app.core.security import create_access_token
from fastapi.testclient import TestClient

client = TestClient(app)


def _create_isolated_store_user(balance: float | None = None) -> tuple[int, dict[str, str]]:
    """Create a fresh account (optionally with a custom wallet balance) to avoid mutating seeded users."""
    suffix = uuid4().hex[:8]
    with Session(engine) as session:
        account = create_account(
            session,
            AccountCreate(
                username=f"store_user_{suffix}",
                email=f"store_user_{suffix}@example.com",
                age=24,
                password="Password123!",
            ),
        )
        account_id = account.id
        if balance is not None:
            wallet = session.exec(
                select(WalletTable).where(WalletTable.account_id == account_id)
            ).first()
            assert wallet is not None
            wallet.balance = balance
            session.add(wallet)
            session.commit()

    token = create_access_token(data={"sub": str(account_id)})
    return account_id, {"Authorization": f"Bearer {token}"}


def test_get_store():
    # Arrange
    token = create_access_token(data={"sub": "1"})
    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Act
    get_store_response = client.get("/store", headers=headers)
    get_wallet_response = client.get("/wallet/me", headers=headers)

    with Session(engine) as session:
        rows = session.exec(select(InventoryPersona.persona).where(
            InventoryPersona.account_id == 1
        )).all()

        personas_owned_against = {p for p in rows}

    # Assert
    assert get_store_response.status_code == 200
    assert get_store_response.json()["balance"] == get_wallet_response.json()["balance"]

    items = get_store_response.json()["items"]

    for item in items:
        assert item["owned"] == (item["persona"] in personas_owned_against)
        assert item["price"] == PERSONAS_PRICE[PersonaTypes(item["persona"])]

    returned_personas = {item["persona"] for item in items}
    expected_personas = {p.value for p in PERSONAS_PRICE.keys()}
    assert returned_personas == expected_personas


def test_purchase_persona_happy_path():
    # Arrange
    _, headers = _create_isolated_store_user(balance=5000.0)
    purchase_headers = {**headers, "Idempotency-Key": f"store-happy-{uuid4()}"}

    # Act
    response = client.post(
        "/store/purchase",
        json={"persona_to_buy": PersonaTypes.FREELANCER.value},
        headers=purchase_headers,
    )

    # Assert purchase response
    assert response.status_code == 200
    body = response.json()
    assert body["bought_persona"] == PersonaTypes.FREELANCER.value
    assert body["amount"] == PERSONAS_PRICE[PersonaTypes.FREELANCER]
    assert body["new_balance"] == 2500.0

    # Assert wallet deducted
    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.status_code == 200
    assert wallet_res.json()["balance"] == 2500.0

    # Assert persona unlocked in /user/me/personas
    personas_res = client.get("/user/me/personas", headers=headers)
    assert personas_res.status_code == 200
    assert PersonaTypes.FREELANCER.value in personas_res.json()["personas"]

    # Assert store catalog reflects owned == True
    store_res = client.get("/store/", headers=headers)
    assert store_res.status_code == 200
    freelancer_item = next(
        item for item in store_res.json()["items"]
        if item["persona"] == PersonaTypes.FREELANCER.value
    )
    assert freelancer_item["owned"] is True

    # Assert newly unlocked persona can now start a game
    game_res = client.post(
        "/games",
        json={"persona": PersonaTypes.FREELANCER.value, "total_players": 2},
        headers=headers,
    )
    assert game_res.status_code == 201


def test_purchase_persona_missing_idempotency_key():
    # Arrange
    _, headers = _create_isolated_store_user(balance=5000.0)

    # Act
    response = client.post(
        "/store/purchase",
        json={"persona_to_buy": PersonaTypes.FREELANCER.value},
        headers=headers,
    )

    # Assert
    assert response.status_code == 400
    assert "idempotency" in response.json()["detail"].lower()

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.json()["balance"] == 5000.0


def test_purchase_persona_idempotency_replay():
    # Arrange
    _, headers = _create_isolated_store_user(balance=6000.0)
    replay_headers = {**headers, "Idempotency-Key": f"store-replay-{uuid4()}"}
    payload = {"persona_to_buy": PersonaTypes.FREELANCER.value}

    # Act
    first_res = client.post("/store/purchase", json=payload, headers=replay_headers)
    second_res = client.post("/store/purchase", json=payload, headers=replay_headers)

    # Assert
    assert first_res.status_code == 200
    assert second_res.status_code == 200
    assert first_res.json() == second_res.json()
    assert first_res.json()["new_balance"] == 3500.0

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.json()["balance"] == 3500.0


def test_purchase_persona_insufficient_funds():
    # Arrange (default starting wallet balance is 1000.0; family costs 4000.0)
    _, headers = _create_isolated_store_user()
    purchase_headers = {**headers, "Idempotency-Key": f"store-broke-{uuid4()}"}

    # Act
    response = client.post(
        "/store/purchase",
        json={"persona_to_buy": PersonaTypes.FAMILY.value},
        headers=purchase_headers,
    )

    # Assert
    assert response.status_code == 400
    assert "insufficient" in response.json()["detail"].lower()

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.json()["balance"] == 1000.0

    personas_res = client.get("/user/me/personas", headers=headers)
    assert PersonaTypes.FAMILY.value not in personas_res.json()["personas"]


def test_purchase_persona_already_owned():
    # Arrange
    _, headers = _create_isolated_store_user(balance=10000.0)
    first_headers = {**headers, "Idempotency-Key": f"store-own-1-{uuid4()}"}
    second_headers = {**headers, "Idempotency-Key": f"store-own-2-{uuid4()}"}
    payload = {"persona_to_buy": PersonaTypes.FREELANCER.value}

    first_res = client.post("/store/purchase", json=payload, headers=first_headers)
    assert first_res.status_code == 200

    # Act
    second_res = client.post("/store/purchase", json=payload, headers=second_headers)

    # Assert
    assert second_res.status_code == 409
    assert "already owned" in second_res.json()["detail"].lower()

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.json()["balance"] == 7500.0


def test_purchase_persona_not_in_store_and_invalid_enum():
    # Arrange
    _, headers = _create_isolated_store_user(balance=5000.0)

    # Act — valid PersonaTypes enum, but not sold in PERSONAS_PRICE
    not_for_sale_res = client.post(
        "/store/purchase",
        json={"persona_to_buy": PersonaTypes.FRESH_GRADUATE.value},
        headers={**headers, "Idempotency-Key": f"store-free-{uuid4()}"},
    )

    # Act — invalid string not in PersonaTypes enum
    invalid_enum_res = client.post(
        "/store/purchase",
        json={"persona_to_buy": "billionaire"},
        headers={**headers, "Idempotency-Key": f"store-bad-{uuid4()}"},
    )

    # Assert
    assert not_for_sale_res.status_code == 404
    assert invalid_enum_res.status_code == 422

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.json()["balance"] == 5000.0


def test_store_unauthenticated():
    # Act
    get_res = client.get("/store/")
    post_res = client.post(
        "/store/purchase",
        json={"persona_to_buy": PersonaTypes.FREELANCER.value},
        headers={"Idempotency-Key": f"store-unauth-{uuid4()}"},
    )

    # Assert
    assert get_res.status_code == 401
    assert post_res.status_code == 401
