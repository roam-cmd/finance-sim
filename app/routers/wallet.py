from app.core.limiter import limiter
from app.services.wallet import wallet_services
from app.schemas.wallet import WalletResponse
from app.schemas.wallet import TransferResponse
from app.core.security import get_current_user, get_session
from app.models.account import AccountTable
from app.schemas.wallet import TransferRequest
from fastapi import Depends, status, APIRouter, Header, Request
from sqlmodel import Session

router = APIRouter()


@router.post(
    "/transfer",
    response_model=TransferResponse,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("10/minute")
def transfer_funds(
    request: Request,
    transfer_in: TransferRequest,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    session: Session = Depends(get_session),
    sender_account: AccountTable = Depends(get_current_user),
):

    return wallet_services.transfer_funds(
        session, sender_account, transfer_in, idempotency_key
    )


@router.get(
    "/",
    response_model=list[WalletResponse],
    status_code=status.HTTP_200_OK,
)
@limiter.limit("10/minute")
def get_all_wallet(
    request: Request,
    offset: int = 0,
    limit: int = 10,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    wallets = wallet_services.get_all_wallets(session, offset, limit)

    return wallets


@router.get(
    "/{account_id}", response_model=WalletResponse, status_code=status.HTTP_200_OK
)
@limiter.limit("10/minute")
def get_wallet(
    request: Request,
    account_id: int,
    session: Session = Depends(get_session),
    current_user: AccountTable = Depends(get_current_user),
):
    wallet = wallet_services.get_wallet_by_account_id(session, account_id)

    return wallet
