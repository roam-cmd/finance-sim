from app.models.enums import PersonaTypes
from pydantic import BaseModel, EmailStr, field_validator
from string import punctuation

class AccountBase(BaseModel):
    username: str
    email: EmailStr
    age: int


class AccountCreate(AccountBase):
    password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str):
        if len(v) < 8:
            raise ValueError("Password should be more than 8 characters")
        if not any(c.isalpha() for c in v):
            raise ValueError("Password should have at least one alphabet")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password should have at least one number character")
        if not any(c.isupper() for c in v):
            raise ValueError("Password should have at least one upper character")
        if not any(c in punctuation for c in v):
            raise ValueError("Password should have at least one special character")
        
        return v


class AccountResponse(AccountBase):
    id: int
    has_seen_tutorial: bool = False


class AccountUpdate(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    age: int | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class OwnedPersonasResponse(BaseModel):
    personas: list[PersonaTypes]