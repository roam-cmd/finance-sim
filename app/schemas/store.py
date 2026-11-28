from app.models.enums import PersonaTypes
from pydantic import BaseModel, Field

class StoreItemResponse(BaseModel):
    persona: PersonaTypes
    price: float = Field(gt=0)
    owned: bool

class StoreCatalogResponse(BaseModel):
    balance: float = Field(ge=0)
    items: list[StoreItemResponse]

class PurchasePersonaRequest(BaseModel):
    persona_to_buy: PersonaTypes

class PurchasePersonaResponse(BaseModel):
    amount: float = Field(gt=0)
    new_balance: float = Field(ge=0)
    bought_persona: PersonaTypes
    message: str