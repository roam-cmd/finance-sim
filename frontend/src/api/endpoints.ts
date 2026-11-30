import type {
  AccountCreate,
  AccountResponse,
  OwnedPersonasResponse,
  TokenResponse,
} from '../types/account';
import type {
  GameCreate,
  GameSessionResponse,
  PlayerActionRequest,
  PlayerActionResponse,
} from '../types/game';
import type {
  PurchasePersonaRequest,
  PurchasePersonaResponse,
  StoreCatalogResponse,
  WalletResponse,
} from '../types/store';
import { apiFetch, type ApiFetchOptions } from './client';

export const authApi = {
  login(email: string, password: string): Promise<TokenResponse> {
    const form = new URLSearchParams({
      username: email,
      password,
    });
    return apiFetch<TokenResponse>('/auth/login', {
      method: 'POST',
      body: form,
      skipAuthRefresh: true,
    });
  },

  register(payload: AccountCreate): Promise<AccountResponse> {
    return apiFetch<AccountResponse>('/user/', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
  },

  logout(): Promise<{ message: string }> {
    return apiFetch<{ message: string }>('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    });
  },

  getMe(options?: ApiFetchOptions): Promise<AccountResponse> {
    return apiFetch<AccountResponse>('/user/me', options);
  },

  getOwnedPersonas(): Promise<OwnedPersonasResponse> {
    return apiFetch<OwnedPersonasResponse>('/user/me/personas');
  },

  markTutorialSeen(): Promise<AccountResponse> {
    return apiFetch<AccountResponse>('/user/me/tutorial', {
      method: 'PATCH',
    });
  },
};

export const gameApi = {
  createGame(payload: GameCreate): Promise<GameSessionResponse> {
    return apiFetch<GameSessionResponse>('/games/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getGame(gameId: number): Promise<GameSessionResponse> {
    return apiFetch<GameSessionResponse>(`/games/${gameId}`);
  },

  submitAction(
    gameId: number,
    payload: PlayerActionRequest,
  ): Promise<PlayerActionResponse> {
    return apiFetch<PlayerActionResponse>(`/games/${gameId}/actions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  advanceTurn(gameId: number): Promise<GameSessionResponse> {
    return apiFetch<GameSessionResponse>(`/games/${gameId}/advance`, {
      method: 'POST',
    });
  },

  quitGame(gameId: number): Promise<GameSessionResponse> {
    return apiFetch<GameSessionResponse>(`/games/${gameId}/quit`, {
      method: 'POST',
    });
  },
};

export const walletApi = {
  getMyWallet(): Promise<WalletResponse> {
    return apiFetch<WalletResponse>('/wallet/me');
  },
};

export const storeApi = {
  getCatalog(): Promise<StoreCatalogResponse> {
    return apiFetch<StoreCatalogResponse>('/store/');
  },

  purchasePersona(
    payload: PurchasePersonaRequest,
    idempotencyKey: string,
  ): Promise<PurchasePersonaResponse> {
    return apiFetch<PurchasePersonaResponse>('/store/purchase', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
  },
};
