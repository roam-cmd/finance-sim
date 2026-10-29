from starlette.status import HTTP_403_FORBIDDEN
from app.core.security import get_current_user
from app.services.account import password_service
from fastapi import APIRouter, Depends, status, HTTPException
from sqlmodel import Session, select
from app.models.account import AccountTable
from app.schemas.account import AccountCreate, AccountResponse, AccountUpdate
from app.core.database import get_session

router = APIRouter()


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def CreateAccountRouter(
    account_in: AccountCreate, session: Session = Depends(get_session)
):

    existing_account = session.exec(
        select(AccountTable).where(AccountTable.email == account_in.email)
    ).first()

    if existing_account:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered"
        )

    account = AccountTable.model_validate(password_service(account_in))
    session.add(account)
    session.commit()
    session.refresh(account)
    return account


@router.get("/me", response_model=AccountResponse)
def GetCurrentUserProfile(current_user: AccountTable = Depends(get_current_user)):
    return current_user


@router.get(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
def GetAccountRouter(account_id: int, session: Session = Depends(get_session)):
    account = session.get(AccountTable, account_id)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Account not found"
        )

    return account


@router.get("/", response_model=list[AccountResponse], status_code=status.HTTP_200_OK)
def GetAllAccountsRouter(
    offset: int = 0, limit: int = 10, session: Session = Depends(get_session)
):
    statement = select(AccountTable).offset(offset).limit(limit)
    accounts = session.exec(statement).all()

    return accounts


@router.patch(
    "/{account_id}",
    response_model=AccountResponse,
    status_code=status.HTTP_200_OK,
)
def AccountUpdateRouter(
    account_id: int, account_in: AccountUpdate, session: Session = Depends(get_session)
):
    account = session.get(AccountTable, account_id)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Account not found"
        )

    update_data = account_in.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(account, key, value)

    session.commit()
    session.refresh(account)
    return account


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
def AccountDeleteRouter(
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):

    account = session.get(AccountTable, account_id)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Account not found"
        )

    if current_user.id != account.id:
        raise HTTPException(status_code=HTTP_403_FORBIDDEN, detail="Not Authorized.")

    session.delete(account)
    session.commit()
