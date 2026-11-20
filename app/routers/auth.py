from app.services.auth import auth_services
from app.core.limiter import limiter
from sqlmodel import select, Session
from app.schemas.account import TokenResponse
from app.core.security import security_services
from starlette.status import HTTP_200_OK
from app.core.database import get_session
from fastapi import APIRouter, Depends, Request
from fastapi.security import OAuth2PasswordRequestForm

router = APIRouter()


@router.post("/auth/login", response_model=TokenResponse, status_code=HTTP_200_OK)
@limiter.limit("5/minute")
def create_token(
    request: Request,
    session: Session = Depends(get_session),
    form_data: OAuth2PasswordRequestForm = Depends(),
):
    account = auth_services.authenticate_user(
        session, form_data.username, form_data.password
    )

    access_token = security_services.create_access_token(data={"sub": str(account.id)})
    return {"access_token": access_token, "token_type": "bearer"}
