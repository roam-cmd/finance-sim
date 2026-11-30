from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from app.core.security import create_access_token
from app.main import app
from app.models.enums import PersonaTypes


def _unique_user_payload(**overrides) -> dict:
    suffix = uuid4().hex[:8]
    payload = {
        "username": f"auth_user_{suffix}",
        "email": f"auth_user_{suffix}@example.com",
        "age": 23,
        "password": "StrongPass1!",
    }
    payload.update(overrides)
    return payload


def test_register_account_happy_path():
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload()

    # Act
    res = client.post("/user/", json=payload)

    # Assert account creation response
    assert res.status_code == 201
    body = res.json()
    assert isinstance(body["id"], int)
    assert body["username"] == payload["username"]
    assert body["email"] == payload["email"]
    assert body["age"] == payload["age"]
    assert body["has_seen_tutorial"] is False
    assert "password" not in body
    assert "hashed_password" not in body

    # Verify default wallet (1000.0) & default persona (fresh_graduate)
    token = create_access_token(data={"sub": str(body["id"])})
    headers = {"Authorization": f"Bearer {token}"}

    wallet_res = client.get("/wallet/me", headers=headers)
    assert wallet_res.status_code == 200
    assert wallet_res.json()["balance"] == 1000.0

    personas_res = client.get("/user/me/personas", headers=headers)
    assert personas_res.status_code == 200
    assert personas_res.json()["personas"] == [PersonaTypes.FRESH_GRADUATE.value]


def test_register_duplicate_email():
    # Arrange
    client = TestClient(app)
    first_payload = _unique_user_payload()
    second_payload = _unique_user_payload(email=first_payload["email"])

    first_res = client.post("/user/", json=first_payload)
    assert first_res.status_code == 201

    # Act
    second_res = client.post("/user/", json=second_payload)

    # Assert
    assert second_res.status_code == 400
    assert "already registered" in second_res.json()["detail"].lower()


@pytest.mark.parametrize(
    "overrides",
    [
        {"password": "Aa1!abc"},       # too short (< 8)
        {"password": "password1!"},    # missing uppercase
        {"password": "Password!!"},    # missing digit
        {"password": "Password123"},   # missing special character
        {"password": "12345678!"},     # missing letter
        {"email": "not-an-email"},     # invalid email format
    ],
)
def test_register_weak_passwords_and_invalid_email(overrides):
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload(**overrides)

    # Act
    res = client.post("/user/", json=payload)

    # Assert
    assert res.status_code == 422


def test_login_happy_path_sets_cookies_and_allows_me():
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload()
    reg_res = client.post("/user/", json=payload)
    assert reg_res.status_code == 201

    # Act
    login_res = client.post(
        "/auth/login",
        data={"username": payload["username"], "password": payload["password"]},
    )

    # Assert login response and cookies
    assert login_res.status_code == 200
    body = login_res.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"
    assert "access_token" in login_res.cookies
    assert "refresh_token" in login_res.cookies

    set_cookie_headers = login_res.headers.get_list("set-cookie")
    assert any("access_token=" in h and "httponly" in h.lower() for h in set_cookie_headers)
    assert any("refresh_token=" in h and "httponly" in h.lower() for h in set_cookie_headers)

    # Assert cookie-only auth works on /user/me
    me_res = client.get("/user/me")
    assert me_res.status_code == 200
    assert me_res.json()["username"] == payload["username"]


def test_login_invalid_credentials():
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload()
    assert client.post("/user/", json=payload).status_code == 201

    # Act — wrong password
    wrong_pw_res = client.post(
        "/auth/login",
        data={"username": payload["username"], "password": "WrongPassword1!"},
    )
    # Act — unknown username
    unknown_user_res = client.post(
        "/auth/login",
        data={"username": f"ghost_{uuid4().hex[:8]}", "password": "StrongPass1!"},
    )

    # Assert
    assert wrong_pw_res.status_code == 401
    assert "access_token" not in wrong_pw_res.cookies
    assert "refresh_token" not in wrong_pw_res.cookies

    assert unknown_user_res.status_code == 401
    assert "access_token" not in unknown_user_res.cookies
    assert "refresh_token" not in unknown_user_res.cookies


def test_tutorial_flag_update():
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload()
    assert client.post("/user/", json=payload).status_code == 201
    assert client.post(
        "/auth/login",
        data={"username": payload["username"], "password": payload["password"]},
    ).status_code == 200

    # Act
    patch_res = client.patch("/user/me/tutorial")
    me_res = client.get("/user/me")
    second_patch_res = client.patch("/user/me/tutorial")

    # Assert
    assert patch_res.status_code == 200
    assert patch_res.json()["has_seen_tutorial"] is True

    assert me_res.status_code == 200
    assert me_res.json()["has_seen_tutorial"] is True

    assert second_patch_res.status_code == 200
    assert second_patch_res.json()["has_seen_tutorial"] is True


def test_refresh_token_happy_path_and_guards():
    # 1. Happy path with logged-in client
    authed_client = TestClient(app)
    payload = _unique_user_payload()
    reg_res = authed_client.post("/user/", json=payload)
    assert reg_res.status_code == 201
    account_id = reg_res.json()["id"]

    login_res = authed_client.post(
        "/auth/login",
        data={"username": payload["username"], "password": payload["password"]},
    )
    assert login_res.status_code == 200

    refresh_res = authed_client.post("/auth/refresh")
    assert refresh_res.status_code == 200
    assert refresh_res.json() == {"message": "Token refreshed"}
    assert "access_token" in refresh_res.cookies
    assert authed_client.get("/user/me").status_code == 200

    # 2. Missing refresh_token cookie -> 401
    anon_client = TestClient(app)
    missing_res = anon_client.post("/auth/refresh")
    assert missing_res.status_code == 401

    # 3. Corrupted refresh_token cookie -> 401
    bad_client = TestClient(app)
    bad_client.cookies.set("refresh_token", "not.a.real.jwt")
    corrupt_res = bad_client.post("/auth/refresh")
    assert corrupt_res.status_code == 401

    # 4. Access token masquerading as refresh_token cookie -> 401
    wrong_type_client = TestClient(app)
    access_token = create_access_token(data={"sub": str(account_id)})
    wrong_type_client.cookies.set("refresh_token", access_token)
    wrong_type_res = wrong_type_client.post("/auth/refresh")
    assert wrong_type_res.status_code == 401


def test_logout_clears_cookies():
    # Arrange
    client = TestClient(app)
    payload = _unique_user_payload()
    assert client.post("/user/", json=payload).status_code == 201
    assert client.post(
        "/auth/login",
        data={"username": payload["username"], "password": payload["password"]},
    ).status_code == 200
    assert client.get("/user/me").status_code == 200

    # Act
    logout_res = client.post("/auth/logout")
    me_after_logout = client.get("/user/me")

    # Assert
    assert logout_res.status_code == 200
    assert logout_res.json() == {"message": "Logged out"}
    assert me_after_logout.status_code == 401
