from app.models.enums import PersonaTypes
from app.models.inventory_persona import InventoryPersona
from app.models.wallet import WalletTable
from app.core.exception import AppError
from app.models.account import AccountTable
from sqlmodel import Session, select
from app.schemas.account import AccountCreate, AccountUpdate, OwnedPersonasResponse, AccountResponse
from app.core.security import hash_password


def password_service(account_in: AccountCreate):
    account_data = account_in.model_dump()
    raw_password = account_data.pop("password")
    account_data["hashed_password"] = hash_password(raw_password)

    return account_data


def create_account(session: Session, account_in: AccountCreate):
    existing_email = session.exec(select(AccountTable).where(
        AccountTable.email == account_in.email
    )).first()

    if existing_email:
        raise AppError("Email already registered", status_code=400)
    
    account = AccountTable.model_validate(password_service(account_in))
    session.add(account)
    session.flush()

    new_wallet = WalletTable(account_id=account.id, balance=1000.0)
    session.add(new_wallet)

    default_persona = InventoryPersona(
        account_id=account.id, persona=PersonaTypes.FRESH_GRADUATE
    )
    session.add(default_persona)

    session.commit()
    session.refresh(account)

    return account


def find_account_by_email(session: Session, account_in: AccountCreate):
    existing_account = session.exec(
        select(AccountTable).where(AccountTable.email == account_in.email)
    ).first()

    if existing_account:
        raise AppError("Email already registered", status_code=400)

    return existing_account


def get_account(session: Session, account_id: int):
    account = session.get(AccountTable, account_id)

    if not account:
        raise AppError("Account not found", status_code=404)

    return account


def get_all_accounts(session: Session, offset: int = 0, limit: int = 10):
    statement = select(AccountTable).offset(offset).limit(limit)
    accounts = session.exec(statement).all()

    return accounts


def update_account(
    session: Session,
    account_in: AccountUpdate,
    account_id: int,
    current_id: int,
):
    account = get_account(session, account_id)

    if not account:
        raise AppError("Account not found", 404)

    if current_id != account_id:
        raise AppError("Not Authorized", status_code=403)

    update_data = account_in.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(account, key, value)

    session.commit()
    session.refresh(account)

    return account


def delete_account(session: Session, account_id: int, current_user: AccountTable):

    account = get_account(session, account_id)

    if not account:
        raise AppError("Account not found", 404)

    if current_user.id != account.id:
        raise AppError("Not Authorized", 403)

    session.delete(account)
    session.commit()

def get_owned_personas(session: Session, account_id: int, current_user: AccountTable):
    account = get_account(session, account_id)

    if not account:
        raise AppError("Account not found", 404)

    if current_user.id != account_id:
        raise AppError("Not Authorized", 403)

    unlocked_personas = session.exec(select(InventoryPersona.persona).where(
        InventoryPersona.account_id == account_id,
    )).all()

    return OwnedPersonasResponse(
        personas=unlocked_personas
    )

def change_seen_tutorial_status(session: Session, current_user: AccountTable):
    current_user.has_seen_tutorial = True

    session.add(current_user)
    session.commit()
    session.refresh(current_user)

    return current_user