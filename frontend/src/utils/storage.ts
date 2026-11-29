const LAST_GAME_KEY = 'finance_sim_last_game_id';
const TUTORIAL_SEEN_KEY = 'nine_wards_seen_tutorial';
const LEGACY_TUTORIAL_SEEN_KEY = 'assay_coin_seen_tutorial';
const THEME_KEY = 'nine_wards_theme';
const LEGACY_THEME_KEY = 'assay_coin_theme';
const SOUND_KEY = 'nine_wards_sound';
const VIEW_MODE_KEY = 'nine_wards_view_mode';
const WARD_LABELS_KEY = 'nine_wards_ward_labels';

export type ThemeMode = 'dark' | 'light';
export type BoardViewMode = '3d' | '2d';

export function getLastGameId(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_GAME_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setLastGameId(id: number): void {
  try {
    window.localStorage.setItem(LAST_GAME_KEY, String(id));
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function clearLastGameId(): void {
  try {
    window.localStorage.removeItem(LAST_GAME_KEY);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function getHasSeenTutorial(): boolean {
  try {
    return (
      window.localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true' ||
      window.localStorage.getItem(LEGACY_TUTORIAL_SEEN_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

export function setHasSeenTutorial(): void {
  try {
    window.localStorage.setItem(TUTORIAL_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function getStoredTheme(): ThemeMode {
  try {
    const raw =
      window.localStorage.getItem(THEME_KEY) ??
      window.localStorage.getItem(LEGACY_THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function setStoredTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function getSoundEnabled(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function getStoredViewMode(): BoardViewMode {
  try {
    return window.localStorage.getItem(VIEW_MODE_KEY) === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

export function setStoredViewMode(mode: BoardViewMode): void {
  try {
    window.localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function getWardLabelsEnabled(): boolean {
  try {
    return window.localStorage.getItem(WARD_LABELS_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setWardLabelsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(WARD_LABELS_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}
