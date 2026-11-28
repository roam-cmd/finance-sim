import type { PersonaType } from './game';

export interface WalletResponse {
  id: number;
  balance: number;
}

export interface StoreItemResponse {
  persona: PersonaType;
  price: number;
  owned: boolean;
}

export interface StoreCatalogResponse {
  balance: number;
  items: StoreItemResponse[];
}

export interface PurchasePersonaRequest {
  persona_to_buy: PersonaType;
}

export interface PurchasePersonaResponse {
  amount: number;
  new_balance: number;
  bought_persona: PersonaType;
  message: string;
}
