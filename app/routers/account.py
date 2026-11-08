from app.services.account import find_account_by_email
from app.services.account import (
    update_account,
    delete_account,
    get_all_accounts,
    get_account,
    create_account,
)
from app.core.security import get_current_user, get_session
from fastapi import APIRouter, Depends, status
from sqlmodel import Session
from app.models.account import AccountTable
from app.schemas.account import AccountCreate, AccountResponse, AccountUpdate

router = APIRouter()


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def CreateAccountRouter(
    account_in: AccountCreate, session: Session = Depends(get_session)
):
    find_account_by_email(session, account_in)

    account_created = create_account(session, account_in)

    return account_created


@router.get("/me", response_model=AccountResponse)
def GetCurrentUserProfile(current_user: AccountTable = Depends(get_current_user)):
    return current_user


@router.get(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
def GetAccountRouter(account_id: int, session: Session = Depends(get_session)):
    account = get_account(session, account_id)

    return account


@router.get("/", response_model=list[AccountResponse], status_code=status.HTTP_200_OK)
def GetAllAccountsRouter(
    offset: int = 0, limit: int = 10, session: Session = Depends(get_session)
):
    accounts = get_all_accounts(session, offset, limit)

    return accounts


@router.patch(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
def AccountUpdateRouter(
    account_id: int,
    account_in: AccountUpdate,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    account_updated = update_account(session, account_in, account_id, current_user.id)

    return account_updated


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
def AccountDeleteRouter(
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    delete_account(session, account_id, current_user)
