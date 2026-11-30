from app.schemas.wallet import TransferResponse
from app.core.exception import AppError
from app.services.account import get_account
from app.models.idempotency import IdempotencyRecord
from app.models.wallet import WalletTable
from app.schemas.wallet import TransferRequest
from app.models.account import AccountTable
from sqlmodel import Session, select


def get_wallet_by_account_id(session: Session, account_id: int):
    wallet = session.exec(
        select(WalletTable)
        .where(WalletTable.account_id == account_id)
        .with_for_update()
    ).first()

    return wallet


def get_all_wallets(session: Session, offset: int = 0, limit: int = 10):
    statement = select(WalletTable).offset(offset).limit(limit)
    wallets = session.exec(statement).all()

    return wallets


def transfer_funds(
    session: Session,
    sender_account: AccountTable,
    transfer_in: TransferRequest,
    idempotency_key: str | None = None,
):
    recipient_account = get_account(session, transfer_in.recipient_id)

    if not recipient_account:
        raise AppError("Account not found", 404)

    if not idempotency_key:
        raise AppError("Idempotency key not provided", status_code=400)

    existing_record = session.get(IdempotencyRecord, idempotency_key)

    if existing_record:
        return TransferResponse.model_validate_json(existing_record.response_body)

    sender_wallet = get_wallet_by_account_id(session, sender_account.id)

    if not sender_wallet:
        raise AppError("Sender wallet not found", status_code=404)

    recipient_wallet = get_wallet_by_account_id(session, transfer_in.recipient_id)

    if not recipient_wallet:
        raise AppError("Recipient wallet not found", status_code=404)

    if sender_account.id == transfer_in.recipient_id:
        raise AppError("Cannot send money to yourself", status_code=422)

    if sender_wallet.balance < transfer_in.amount:
        raise AppError("Not enough money to send", 400)

    sender_wallet.balance -= transfer_in.amount
    recipient_wallet.balance += transfer_in.amount

    response = TransferResponse(
        sender_id=sender_account.id,
        recipient_id=transfer_in.recipient_id,
        amount=transfer_in.amount,
        new_balance=sender_wallet.balance,
        message="Transfer successful",
    )

    record = IdempotencyRecord(
        key=idempotency_key,
        account_id=sender_account.id,
        status_code=200,
        response_body=response.model_dump_json(),
    )
    session.add_all([record, sender_wallet, recipient_wallet])
    session.commit()
    session.refresh(sender_wallet)

    return response
