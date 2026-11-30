const shadedColorCache = new Map<string, string>();

/**
 * Pre-computes shaded RGB strings from #RRGGBB hex colors so 3D faces avoid
 * expensive runtime CSS `filter: brightness(...)` GPU passes.
 */
export function shadeHex(hex: string, factor: number): string {
  const key = `${hex}:${factor}`;
  const cached = shadedColorCache.get(key);
  if (cached) return cached;

  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;

  const r = Math.min(255, Math.max(0, Math.round(Number.parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(Number.parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(Number.parseInt(clean.slice(4, 6), 16) * factor)));

  const result = `rgb(${r}, ${g}, ${b})`;
  shadedColorCache.set(key, result);
  return result;
}
