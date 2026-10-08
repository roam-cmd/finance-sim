from fastapi import APIRouter
from app.schemas.account import AccountCreate, AccountResponse

router = APIRouter()


@router.post("/", response_model=AccountResponse)
def CreateAccountRouter(account_in: AccountCreate):
    return account_in
