from sqlmodel import SQLModel, Field


# This wallet is physical and different from E-wallet and banks.
class WalletTable(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    account_id: int = Field(foreign_key="accounttable.id")
    balance: float = Field(default=0.0)
