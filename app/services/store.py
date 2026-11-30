from app.models.idempotency import IdempotencyRecord
from app.services.account import get_account
from app.models.inventory_persona import InventoryPersona
from app.core.exception import AppError
from app.services.wallet import get_wallet_by_account_id
from app.models.account import AccountTable
from sqlmodel import Session, select
from app.models.enums import PersonaTypes
from app.schemas.store import StoreItemResponse, StoreCatalogResponse, PurchasePersonaRequest, PurchasePersonaResponse


PERSONAS_PRICE: dict[PersonaTypes, float] = {
    PersonaTypes.FREELANCER: 2500.0,
    PersonaTypes.FAMILY: 4000.0,
    PersonaTypes.DEBT_SURVIVOR: 3000.0
}


def get_store_catalog(session: Session, current_user: AccountTable):

    account = get_account(session, current_user.id)

    if not account: 
        raise AppError("Account not found", status_code=404)

    if not account.id == current_user.id:
        raise AppError("Not Authorized", status_code=401)

    wallet = get_wallet_by_account_id(session, current_user.id)

    if not wallet:
        raise AppError("No wallet found", status_code=404)

    owned_personas = session.exec(select(InventoryPersona).where(InventoryPersona.account_id == current_user.id)).all()

    owned_personas_set = {row.persona for row in owned_personas}

    items: list[StoreItemResponse] = []
    for persona, price in PERSONAS_PRICE.items():
        items.append( 
            StoreItemResponse(
                persona=persona,
                price=price,
                owned=(persona in owned_personas_set)
            )
        )

    return StoreCatalogResponse(
        balance=wallet.balance,
        items=items
    )


def purchase_persona(session: Session, current_user: AccountTable, purchase_in: PurchasePersonaRequest, idempotency_key: str | None = None):
    account = get_account(session, current_user.id)

    if not account:
        raise AppError("Account not found", status_code=404)

    if not account.id == current_user.id:
        raise AppError("Not Authorized", status_code=401)

    if not idempotency_key:
        raise AppError("Idempotency not provided", status_code=400)

    existing_record = session.get(IdempotencyRecord, idempotency_key)

    if existing_record:
        return PurchasePersonaResponse.model_validate_json(existing_record.response_body)

    owned_personas = session.exec(
        select(InventoryPersona)
        .where(InventoryPersona.account_id == current_user.id)
    ).all()

    owned_personas_set = {row.persona for row in owned_personas}

    if purchase_in.persona_to_buy not in PERSONAS_PRICE.keys():
        raise AppError("This Persona does not exist", status_code=404)

    if purchase_in.persona_to_buy in owned_personas_set:
        raise AppError("You already owned this persona", status_code=409)

    wallet = get_wallet_by_account_id(session, current_user.id)

    if not wallet:
        raise AppError("Wallet not found", status_code=404)

    price = PERSONAS_PRICE[purchase_in.persona_to_buy]

    if wallet.balance < price:
        raise AppError("Insufficient balance", status_code=400)

    wallet.balance -= price

    new_persona_in_inventory = InventoryPersona(
        account_id=current_user.id,
        persona=purchase_in.persona_to_buy,
    )

    response = PurchasePersonaResponse(
        bought_persona=purchase_in.persona_to_buy,
        amount=price,
        new_balance=wallet.balance,
        message="Bought Persona successfully"
    )

    record = IdempotencyRecord(
        key=idempotency_key,
        account_id=current_user.id,
        status_code=200,
        response_body=response.model_dump_json()
    )

    session.add_all([record, new_persona_in_inventory, wallet])
    session.commit()
    session.refresh(wallet)

    return response