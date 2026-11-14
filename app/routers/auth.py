from app.core.limiter import limiter
from sqlmodel import select, Session
from app.schemas.account import TokenResponse
from app.core.security import create_access_token, verify_password
from app.models.account import AccountTable
from starlette.status import HTTP_200_OK
from app.core.database import get_session
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm

router = APIRouter()


@router.post("/auth/login", response_model=TokenResponse, status_code=HTTP_200_OK)
@limiter.limit("5/minute")
def CreateToken(
    request: Request,
    session: Session = Depends(get_session),
    form_data: OAuth2PasswordRequestForm = Depends(),
):
    statement = select(AccountTable).where(AccountTable.username == form_data.username)
    account = session.exec(statement).first()

    if not account or not verify_password(form_data.password, account.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )

    access_token = create_access_token(data={"sub": str(account.id)})
    return {"access_token": access_token, "token_type": "bearer"}
