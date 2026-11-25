import type { PersonaType } from './game';

export interface AccountCreate {
  username: string;
  email: string;
  age: number;
  password: string;
}

export interface AccountResponse {
  id: number;
  username: string;
  email: string;
  age: number;
  has_seen_tutorial?: boolean;
}

export interface AccountUpdate {
  username?: string | null;
  email?: string | null;
  age?: number | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface OwnedPersonasResponse {
  personas: PersonaType[];
}
