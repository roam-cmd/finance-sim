from app.core.exception import AppError
from app.services import auth as auth_services
from app.core.limiter import limiter
from sqlmodel import Session
from app.schemas.account import TokenResponse
from app.core import security as security_services
from starlette.status import HTTP_200_OK
from app.core.database import get_session
from fastapi import APIRouter, Depends, Request, Response
from fastapi.security import OAuth2PasswordRequestForm
import jwt

router = APIRouter()


@router.post("/auth/login", response_model=TokenResponse, status_code=HTTP_200_OK)
@limiter.limit("5/minute")
def create_token(
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
    form_data: OAuth2PasswordRequestForm = Depends(),
):
    account = auth_services.authenticate_user(
        session, form_data.username, form_data.password
    )

    access_token = security_services.create_access_token(data={"sub": str(account.id)})
    
    refresh_token = security_services.create_refresh_token(data={"sub": str(account.id)})

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        samesite="lax",
        max_age=security_services.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=7 * 24 * 60 * 60
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/auth/refresh")
@limiter.limit("5/minute")
def refresh_token(request: Request, response: Response):
    refresh_token = request.cookies.get("refresh_token")

    if not refresh_token:
        raise AppError("Missing Refresh token", status_code=401)

    try:
        decoded = jwt.decode(refresh_token, security_services.SECRET_KEY, algorithms=[security_services.ALGORITHM])

    except jwt.PyJWTError:
        raise AppError("Invalid or expired refresh token", status_code=401)

    account_id = decoded.get("sub")

    if decoded.get("type") != "refresh" or not account_id:
        raise AppError("Invalid refresh token", status_code=401)

    new_access_token = security_services.create_access_token(data={"sub": account_id})

    response.set_cookie(
        key="access_token",
        value=new_access_token,
        httponly=True,
        samesite="lax",
        max_age=security_services.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )

    return {"message": "Token refreshed"}

@router.post("/auth/logout")
@limiter.limit("5/minute")
def logout(request: Request, response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")

    return {"message": "Logged out"}