from app.models.enums import PersonaTypes
from pydantic import BaseModel, EmailStr, Field


class AccountBase(BaseModel):
    username: str
    email: EmailStr
    age: int


class AccountCreate(AccountBase):
    password: str


class AccountResponse(AccountBase):
    id: int


class AccountUpdate(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    age: int | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class OwnedPersonasResponse(BaseModel):
    personas: list[PersonaTypes]