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
    account = AccountTable.model_validate(account_in)
    session.add(account)
    session.commit()
    session.refresh(account)
    return account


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
def AccountDeleteRouter(account_id: int, session: Session = Depends(get_session)):
    account = session.get(AccountTable, account_id)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Account not found"
        )

    session.delete(account)
    session.commit()
