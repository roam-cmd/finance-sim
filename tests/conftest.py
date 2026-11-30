from app.schemas.account import AccountCreate
from app.services.account import create_account
import pytest
from app.core.database import init_db, engine
from sqlmodel import SQLModel, Session
from app.models.account import AccountTable
from app.core.limiter import limiter

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    # 1. SETUP: Runs before ANY test executes
    # Disable limiter
    limiter.enabled = False

    # Create all tables in the empty PostgreSQL database:
    init_db()

    # Seed User 1 and User 2 + their wallets:
    with Session(engine) as session:
        account_1 = session.get(AccountTable, 1)

        if not account_1:
            account_1_payload = AccountCreate(
                username="test_1_account",
                email="test_1_account@gmail.com",
                age=21,
                password="Password123!",
            )

            create_account(session, account_1_payload)

        account_2 = session.get(AccountTable, 2)

        if not account_2:
            account_2_payload = AccountCreate(
                username="test_2_account",
                email="test_2_account@gmail.com",
                age=21,
                password="Password123!",
            )

            create_account(session, account_2_payload)

    yield  # <--- Pytest runs all 6 of your test functions right here!

    # 3. TEARDOWN (Optional): Clean up tables when all tests finish
    SQLModel.metadata.drop_all(engine)
