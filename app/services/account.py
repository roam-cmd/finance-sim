from app.schemas.account import AccountCreate
from app.core.security import hash_password


def password_service(account_in: AccountCreate):
    account_data = account_in.model_dump()
    raw_password = account_data.pop("password")
    account_data["hashed_password"] = hash_password(raw_password)

    return account_data
