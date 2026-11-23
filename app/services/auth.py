from app.core.security import verify_password
from fastapi import HTTPException, status
from app.models.account import AccountTable
from sqlmodel import Session, select


def authenticate_user(session: Session, username: str, password: str):
    statement = select(AccountTable).where(AccountTable.username == username)
    account = session.exec(statement).first()

    if not account or not verify_password(password, account.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )

    return account
