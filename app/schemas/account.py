from pydantic import BaseModel, EmailStr


class AccountBase(BaseModel):
    username: str
    email: EmailStr
    age: int


class AccountCreate(AccountBase):
    password: str


class AccountResponse(AccountBase):
    id: int
