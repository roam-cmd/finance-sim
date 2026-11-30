from app.core.security import get_current_user
from app.models.account import AccountTable
from app.core.database import get_session
from sqlmodel import Session
from app.core.limiter import limiter
from app.schemas.store import StoreCatalogResponse, PurchasePersonaResponse, PurchasePersonaRequest
from fastapi import APIRouter, status, Depends, Request, Header
from app.services import store as store_services

router = APIRouter()


@router.get("/", response_model=StoreCatalogResponse, status_code=status.HTTP_200_OK)
@limiter.limit("10/minute")
def get_store_catalog(
    request: Request, 
    session: Session = Depends(get_session), 
    current_user: AccountTable = Depends(get_current_user)
):
    
    return store_services.get_store_catalog(session, current_user)

@router.post("/purchase", response_model=PurchasePersonaResponse, status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")
def purchase_persona(
    request: Request, 
    purchase_in: PurchasePersonaRequest, 
    idempotency_key: str | None = Header(default=None, alias="idempotency-key"),
    session: Session = Depends(get_session), 
    current_user: AccountTable = Depends(get_current_user)
):
    return store_services.purchase_persona(session, current_user, purchase_in, idempotency_key)