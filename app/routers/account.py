from app.services.account import find_account_by_email
from app.services.account import (
    update_account,
    delete_account,
    get_all_accounts,
    get_account,
    create_account,
)
from app.core.security import get_current_user, get_session
from fastapi import APIRouter, Depends, status, Request
from sqlmodel import Session
from app.models.account import AccountTable
from app.schemas.account import AccountCreate, AccountResponse, AccountUpdate
from app.core.limiter import limiter

router = APIRouter()


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def CreateAccountRouter(
    request: Request, account_in: AccountCreate, session: Session = Depends(get_session)
):
    find_account_by_email(session, account_in)

    account_created = create_account(session, account_in)

    return account_created


@router.get("/me", response_model=AccountResponse)
@limiter.limit("5/minute")
def GetCurrentUserProfile(
    request: Request, current_user: AccountTable = Depends(get_current_user)
):
    return current_user


@router.get(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def GetAccountRouter(
    request: Request, account_id: int, session: Session = Depends(get_session)
):
    account = get_account(session, account_id)

    return account


@router.get("/", response_model=list[AccountResponse], status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")
def GetAllAccountsRouter(
    request: Request,
    offset: int = 0,
    limit: int = 10,
    session: Session = Depends(get_session),
):
    accounts = get_all_accounts(session, offset, limit)

    return accounts


@router.patch(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def AccountUpdateRouter(
    request: Request,
    account_id: int,
    account_in: AccountUpdate,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    account_updated = update_account(session, account_in, account_id, current_user.id)

    return account_updated


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("5/minute")
def AccountDeleteRouter(
    request: Request,
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    delete_account(session, account_id, current_user)
