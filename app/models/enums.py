from enum import Enum


class PersonaTypes(str, Enum):
    FRESH_GRADUATE = "fresh_graduate"
    FREELANCER = "freelancer"
    FAMILY = "family"
    DEBT_SURVIVOR = "debt_survivor"


class GameStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class DistrictTypes(str, Enum):
    UNIVERSITY = "university"
    RESIDENTIAL = "residential"
    BANK = "bank"
    MARKET = "market"
    CITY_CENTER = "city_center"
    OFFICE = "office"
    SLUMS = "slums"
    HOSPITAL = "hospital"
    INVESTMENT = "investment"
