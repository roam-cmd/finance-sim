export type PersonaType =
  | 'fresh_graduate'
  | 'freelancer'
  | 'family'
  | 'debt_survivor';

export type GameStatus = 'pending' | 'active' | 'completed' | 'abandoned';

export type DistrictType =
  | 'university'
  | 'residential'
  | 'bank'
  | 'market'
  | 'city_center'
  | 'office'
  | 'slums'
  | 'hospital'
  | 'investment';

export interface ExplanationPanel {
  title: string;
  concept: string;
  lesson: string;
  actionable_takeaway: string;
}

export interface BaseTileEvent {
  description: string;
  cash_delta: number;
  debt_delta: number;
  income_delta: number;
  explanation: ExplanationPanel;
}

export interface BankLoanEvent extends BaseTileEvent {
  event_type: 'bank_loan';
  loan_amount: number;
  interest_rate: number;
}

export interface MarketExpenseEvent extends BaseTileEvent {
  event_type: 'market_expense';
  item_name: string;
  cost: number;
}

export interface ResidentialRentEvent extends BaseTileEvent {
  event_type: 'residential_rent';
  rent_amount: number;
}

export interface UniversityEvent extends BaseTileEvent {
  event_type: 'university_event';
  program_field: string;
}

export interface CityCenterEvent extends BaseTileEvent {
  event_type: 'city_center_event';
  category: string;
}

export interface OfficeEvent extends BaseTileEvent {
  event_type: 'office_event';
  role_impact: string;
}

export interface SlumsEvent extends BaseTileEvent {
  event_type: 'slums_event';
  risk_level: string;
}

export interface HospitalEvent extends BaseTileEvent {
  event_type: 'hospital_event';
  procedure: string;
}

export interface InvestmentEvent extends BaseTileEvent {
  event_type: 'investment_event';
  asset_class: string;
}

export type TileEvent =
  | BankLoanEvent
  | MarketExpenseEvent
  | ResidentialRentEvent
  | UniversityEvent
  | CityCenterEvent
  | OfficeEvent
  | SlumsEvent
  | HospitalEvent
  | InvestmentEvent;

export interface Tile {
  district: DistrictType;
  x: number;
  y: number;
  is_landmark: boolean;
  has_event: boolean;
  event_type: string | null;
}

export interface Player {
  id: number;
  game_id: number;
  account_id: number | null;
  x: number;
  y: number;
  cash: number;
  debt: number;
  net_worth: number;
  persona: PersonaType;
  bankrupt: boolean;
  income_bonus: number;
}

export interface GameCreate {
  persona: PersonaType;
  total_players: number;
}

export interface GameSessionResponse {
  id: number;
  status: GameStatus;
  current_round: number;
  max_rounds: number;
  current_player_index: number;
  players: Player[];
  board: Tile[];
  winner_id: number | null;
  has_moved?: boolean;
}

export interface PlayerActionRequest {
  target_x: number;
  target_y: number;
}

export interface PlayerActionResponse {
  player: Player;
  event: TileEvent | null;
  district: DistrictType;
}
