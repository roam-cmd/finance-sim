# This include different banks and saving mechanism
from sqlmodel import SQLModel, Field

class BankTable(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    account_id: int = Field(foreign_key="accounttable.id")
    current_balance: float
    saving_balance: float