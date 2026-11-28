from pydantic import BaseModel, Field


class TransferRequest(BaseModel):
    sender_id: int
    recipient_id: int
    amount: float = Field(gt=0)


class TransferResponse(BaseModel):
    sender_id: int
    recipient_id: int
    amount: float
    new_balance: float
    message: str


class WalletResponse(BaseModel):
    id: int
    balance: float = Field(ge=0)
