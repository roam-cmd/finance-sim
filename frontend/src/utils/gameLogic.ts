import type { DistrictType, Player, Tile, TileEvent } from '../types/game';

export function isValidMoveTarget(tile: Tile, player: Player): boolean {
  if (tile.is_landmark || (tile.x % 3 === 1 && tile.y % 3 === 1)) {
    return false;
  }
  const dx = Math.abs(tile.x - player.x);
  const dy = Math.abs(tile.y - player.y);
  return Math.max(dx, dy) === 1;
}

export function isWithinRevealRange(tile: Tile, player: Player): boolean {
  if (tile.is_landmark || (tile.x % 3 === 1 && tile.y % 3 === 1)) {
    return false;
  }
  const dx = Math.abs(tile.x - player.x);
  const dy = Math.abs(tile.y - player.y);
  return Math.max(dx, dy) === 1;
}

export function buildTileMap(board: Tile[]): Map<string, Tile> {
  const map = new Map<string, Tile>();
  for (const tile of board) {
    map.set(`${tile.x},${tile.y}`, tile);
  }
  return map;
}

export function getEventDetailBadge(event: TileEvent): {
  label: string;
  value: string;
} {
  switch (event.event_type) {
    case 'bank_loan':
      return {
        label: 'Credit Terms',
        value:
          event.loan_amount > 0
            ? `${Math.round(event.interest_rate * 100)}% APR`
            : 'Deposit / Fee',
      };
    case 'market_expense':
      return { label: 'Item', value: event.item_name };
    case 'residential_rent':
      return {
        label: 'Lease',
        value: event.rent_amount > 0 ? 'Tenant Charge' : 'Sublet Credit',
      };
    case 'university_event':
      return { label: 'Program', value: event.program_field };
    case 'city_center_event':
      return { label: 'Division', value: event.category };
    case 'office_event':
      return { label: 'Career', value: event.role_impact };
    case 'slums_event':
      return { label: 'Risk Level', value: event.risk_level };
    case 'hospital_event':
      return { label: 'Procedure', value: event.procedure };
    case 'investment_event':
      return { label: 'Asset Class', value: event.asset_class };
  }
}

export interface BotMoveRecap {
  playerId: number;
  persona: Player['persona'];
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  district: DistrictType | null;
  cashDelta: number;
  debtDelta: number;
  netWorthDelta: number;
  becameBankrupt: boolean;
}

export function computeBotRecaps(
  before: Player[],
  after: Player[],
  tileMap: Map<string, Tile>,
): BotMoveRecap[] {
  const beforeById = new Map(before.map((p) => [p.id, p]));
  const recaps: BotMoveRecap[] = [];

  for (const next of after) {
    if (next.account_id !== null) continue;
    const prev = beforeById.get(next.id);
    if (!prev) continue;

    const moved = prev.x !== next.x || prev.y !== next.y;
    const cashDelta = next.cash - prev.cash;
    const debtDelta = next.debt - prev.debt;
    const netWorthDelta = next.net_worth - prev.net_worth;
    const becameBankrupt = !prev.bankrupt && next.bankrupt;

    if (!moved && cashDelta === 0 && debtDelta === 0 && !becameBankrupt) {
      continue;
    }

    const landedTile = tileMap.get(`${next.x},${next.y}`);
    recaps.push({
      playerId: next.id,
      persona: next.persona,
      fromX: prev.x,
      fromY: prev.y,
      toX: next.x,
      toY: next.y,
      district: landedTile?.district ?? null,
      cashDelta,
      debtDelta,
      netWorthDelta,
      becameBankrupt,
    });
  }

  return recaps;
}
