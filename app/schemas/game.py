from app.models.player import Player
from app.models.enums import GameStatus, PersonaTypes, DistrictTypes
from pydantic import BaseModel, Field
from typing import Literal, Annotated, Union


class ExplanationPanel(BaseModel):
    title: str
    concept: str
    lesson: str
    actionable_takeaway: str


class BaseTileEvent(BaseModel):
    description: str
    cash_delta: float = 0.0
    debt_delta: float = 0.0
    income_delta: float = 0.0
    explanation: ExplanationPanel


class BankLoanEvent(BaseTileEvent):
    event_type: Literal["bank_loan"] = "bank_loan"
    loan_amount: float
    interest_rate: float


class MarketExpenseEvent(BaseTileEvent):
    event_type: Literal["market_expense"] = "market_expense"
    item_name: str
    cost: float

class ResidentialRentEvent(BaseTileEvent):
    event_type: Literal["residential_rent"] = "residential_rent"
    rent_amount: float


class UniversityEvent(BaseTileEvent):
    event_type: Literal["university_event"] = "university_event"
    program_field: str


class CityCenterEvent(BaseTileEvent):
    event_type: Literal["city_center_event"] = "city_center_event"
    category: str


class OfficeEvent(BaseTileEvent):
    event_type: Literal["office_event"] = "office_event"
    role_impact: str


class SlumsEvent(BaseTileEvent):
    event_type: Literal["slums_event"] = "slums_event"
    risk_level: str


class HospitalEvent(BaseTileEvent):
    event_type: Literal["hospital_event"] = "hospital_event"
    procedure: str


class InvestmentEvent(BaseTileEvent):
    event_type: Literal["investment_event"] = "investment_event"
    asset_class: str

TileEvent = Annotated[
    Union[BankLoanEvent, MarketExpenseEvent, ResidentialRentEvent, UniversityEvent, CityCenterEvent, OfficeEvent, SlumsEvent, HospitalEvent, InvestmentEvent],
    Field(discriminator="event_type"),
]


class Tile(BaseModel):
    district: DistrictTypes
    x: int = Field(ge=0, le=8)  
    y: int = Field(ge=0, le=8)
    is_landmark: bool = False
    has_event: bool = False
    event_type: str | None = None


class GameCreate(BaseModel):
    persona: PersonaTypes = PersonaTypes.FRESH_GRADUATE
    total_players: int = Field(default=2, ge=2, le=4)


class GameSessionResponse(BaseModel):
    id: int
    status: GameStatus
    current_round: int
    max_rounds: int
    current_player_index: int
    players: list[Player]
    board: list[Tile]
    has_moved: bool = False
    winner_id: int | None = None


class PlayerActionRequest(BaseModel):
    target_x: int = Field(ge=0, le=8)
    target_y: int = Field(ge=0, le=8)


class PlayerActionResponse(BaseModel):
    player: Player
    event: TileEvent | None = None
    district: DistrictTypes
