from app.services import account as account_services
from app.core.security import get_current_user, get_session
from fastapi import APIRouter, Depends, status, Request
from sqlmodel import Session
from app.models.account import AccountTable
from app.schemas.account import AccountCreate, AccountResponse, AccountUpdate, OwnedPersonasResponse
from app.core.limiter import limiter

router = APIRouter()


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def create_account(
    request: Request,
    account_in: AccountCreate,
    session: Session = Depends(get_session),
):
    account_services.find_account_by_email(session, account_in)

    account_created = account_services.create_account(session, account_in)

    return account_created


@router.get("/me", response_model=AccountResponse)
@limiter.limit("5/minute")
def get_current_user_profile(
    request: Request,
    current_user: AccountTable = Depends(get_current_user),
):
    return current_user


@router.get("/me/personas", response_model=OwnedPersonasResponse, status_code=status.HTTP_200_OK)
@limiter.limit("10/minute")
def get_owned_personas(
    request: Request,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user)
):
    return account_services.get_owned_personas(session, current_user.id, current_user)


@router.patch("/me/tutorial", response_model=AccountResponse, status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")
def change_seen_tutorial_status(
    request: Request, 
    session: Session = Depends(get_session), 
    current_user: AccountTable = Depends(get_current_user)
):
    return account_services.change_seen_tutorial_status(session, current_user)


@router.get(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def get_account(
    request: Request,
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    account = account_services.get_account(session, account_id)

    return account


@router.get("/", response_model=list[AccountResponse], status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")
def get_all_accounts(
    request: Request,
    offset: int = 0,
    limit: int = 10,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    accounts = account_services.get_all_accounts(session, offset, limit)

    return accounts


@router.patch(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def update_account(
    request: Request,
    account_id: int,
    account_in: AccountUpdate,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    account_updated = account_services.update_account(
        session, account_in, account_id, current_user.id
    )

    return account_updated


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("5/minute")
def delete_account(
    request: Request,
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    account_services.delete_account(session, account_id, current_user)

