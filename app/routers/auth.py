from app.services.auth import authenticate_user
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
    account = authenticate_user(session, form_data.username, form_data.password)

    access_token = create_access_token(data={"sub": str(account.id)})
    return {"access_token": access_token, "token_type": "bearer"}
