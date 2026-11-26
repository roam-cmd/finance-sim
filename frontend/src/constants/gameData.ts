import type { DistrictType, PersonaType } from '../types/game';

export interface PersonaMetadata {
  id: PersonaType;
  name: string;
  tagline: string;
  startingCash: number;
  startingDebt: number;
  startingNetWorth: number;
  incomeLabel: string;
  passiveTitle: string;
  passiveDescription: string;
  tokenColor: string;
  tokenAccent: string;
}

export const PERSONA_METADATA: Record<PersonaType, PersonaMetadata> = {
  fresh_graduate: {
    id: 'fresh_graduate',
    name: 'Fresh Graduate',
    tagline: 'Low liquidity, student debt, high human-capital upside.',
    startingCash: 100,
    startingDebt: 20000,
    startingNetWorth: -19900,
    incomeLabel: '$1,500 / turn',
    passiveTitle: 'Upskill',
    passiveDescription:
      '50% tuition discount and +$500/turn salary boost on University upskill tiles.',
    tokenColor: '#2D6A4F',
    tokenAccent: '#E6C36A',
  },
  family: {
    id: 'family',
    name: 'Family',
    tagline: 'Strong reserves, heavy mortgage, steady household cash flow.',
    startingCash: 15000,
    startingDebt: 150000,
    startingNetWorth: -135000,
    incomeLabel: '$3,500 / turn',
    passiveTitle: 'Child Tax Credit',
    passiveDescription:
      'Double tax refund ($1,200) on City Center tax refund tiles; higher housing costs.',
    tokenColor: '#A46A34',
    tokenAccent: '#F2EFE9',
  },
  freelancer: {
    id: 'freelancer',
    name: 'Freelancer',
    tagline: 'Volatile income, modest debt, high-margin hustle upside.',
    startingCash: 2500,
    startingDebt: 5000,
    startingNetWorth: -2500,
    incomeLabel: '$500 – $4,500 / turn',
    passiveTitle: 'Hustle',
    passiveDescription:
      'Double payout on Market side hustles and Office performance bonus tiles.',
    tokenColor: '#C44549',
    tokenAccent: '#F2EFE9',
  },
  debt_survivor: {
    id: 'debt_survivor',
    name: 'Debt Survivor',
    tagline: 'Razor-thin cash, heavy bad debt, hardened street instincts.',
    startingCash: 50,
    startingDebt: 65000,
    startingNetWorth: -64950,
    incomeLabel: '$1,800 / turn',
    passiveTitle: 'Street Smart',
    passiveDescription:
      'Completely immune to predatory 400% APR payday loan traps in the Slums.',
    tokenColor: '#4E547A',
    tokenAccent: '#E6C36A',
  },
};

export interface DistrictMetadata {
  id: DistrictType;
  name: string;
  monumentName: string;
  theme: string;
  washClass: string;
  badgeColor: string;
}

export const DISTRICT_METADATA: Record<DistrictType, DistrictMetadata> = {
  university: {
    id: 'university',
    name: 'University',
    monumentName: 'Founders Clocktower',
    theme: 'Education, student loans, merit grants, and permanent upskilling.',
    washClass: 'district-wash-university',
    badgeColor: '#5B76B5',
  },
  residential: {
    id: 'residential',
    name: 'Residential',
    monumentName: 'Heritage Commons',
    theme: 'Monthly rent, lease hikes, and house-hacking sublet income.',
    washClass: 'district-wash-residential',
    badgeColor: '#B57B4C',
  },
  bank: {
    id: 'bank',
    name: 'Bank',
    monumentName: 'Reserve Vault',
    theme: 'Personal credit lines, high-yield savings APY, and overdraft fees.',
    washClass: 'district-wash-bank',
    badgeColor: '#2E8B6B',
  },
  market: {
    id: 'market',
    name: 'Market',
    monumentName: 'Grand Arcade',
    theme: 'Grocery inflation, appliance repairs, bulk savings, and side hustles.',
    washClass: 'district-wash-market',
    badgeColor: '#C2922B',
  },
  city_center: {
    id: 'city_center',
    name: 'City Center',
    monumentName: 'Civic Rotunda',
    theme: 'Tax audits, annual refunds, Child Tax Credits, and civic grants.',
    washClass: 'district-wash-city-center',
    badgeColor: '#3368A0',
  },
  office: {
    id: 'office',
    name: 'Office',
    monumentName: 'Commerce Spire',
    theme: 'Furloughs, merit bonuses, and permanent career promotions.',
    washClass: 'district-wash-office',
    badgeColor: '#4A89AA',
  },
  slums: {
    id: 'slums',
    name: 'Slums',
    monumentName: 'Crossroads Alley',
    theme: 'Predatory payday loans, uninsured cash loss, and salvage flips.',
    washClass: 'district-wash-slums',
    badgeColor: '#D14B52',
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital',
    monumentName: 'Memorial Clinic',
    theme: 'ER medical bills, prescription costs, and preventive wellness rebates.',
    washClass: 'district-wash-hospital',
    badgeColor: '#3A9478',
  },
  investment: {
    id: 'investment',
    name: 'Investment',
    monumentName: 'Exchange Hall',
    theme: 'Index market dips, dividend ETF payouts, and bull market rallies.',
    washClass: 'district-wash-investment',
    badgeColor: '#66A3BF',
  },
};

export const FINANCIAL_TERM_TOOLTIPS = {
  cash: {
    label: 'Liquid Cash (Assets)',
    explanation:
      'Money you have on hand right now to pay bills, rent, or tuition. If your cash AND net worth both drop below $0, you go bankrupt.',
  },
  debt: {
    label: 'Total Debt (Liabilities)',
    explanation:
      'Total money you owe (student loans, mortgages, credit lines). Any unpaid debt grows by 2% interest every time you end your turn.',
  },
  netWorth: {
    label: 'Net Worth',
    explanation:
      'Your true financial score: Liquid Cash minus Total Debt. Highest Net Worth at the end of Round 20 wins the match.',
  },
  income: {
    label: 'Turn Income + Bonus',
    explanation:
      'The paycheck added to your cash every time you click End Turn, plus any permanent salary boosts earned from Upskilling or Promotions.',
  },
} as const;

export type EventPolarity = 'opportunity' | 'hazard' | 'tradeoff';

export interface EventPreviewMeta {
  title: string;
  polarity: EventPolarity;
}

export const EVENT_PREVIEW_METADATA: Record<string, EventPreviewMeta> = {
  market_grocery_inflation: { title: 'Grocery Inflation', polarity: 'hazard' },
  market_side_hustle: { title: 'Weekend Side Hustle', polarity: 'opportunity' },
  market_appliance_repair: { title: 'Appliance Repair', polarity: 'hazard' },
  market_bulk_discount: { title: 'Wholesale Bulk Buy', polarity: 'opportunity' },

  bank_personal_loan: { title: 'Personal Credit Line', polarity: 'tradeoff' },
  bank_savings_interest: { title: 'High-Yield Savings APY', polarity: 'opportunity' },
  bank_overdraft_fee: { title: 'Overdraft Fee', polarity: 'hazard' },

  residential_monthly_rent: { title: 'Monthly Rent Due', polarity: 'hazard' },
  residential_roommate_sublet: { title: 'Roommate Sublet', polarity: 'opportunity' },
  residential_rent_hike: { title: 'Lease Renewal Hike', polarity: 'hazard' },

  university_upskill: { title: 'Career Upskill', polarity: 'tradeoff' },
  university_merit_grant: { title: 'Merit Grant', polarity: 'opportunity' },
  university_student_loan_interest: {
    title: 'Student Loan Interest',
    polarity: 'hazard',
  },

  city_tax_audit: { title: 'Municipal Tax Audit', polarity: 'hazard' },
  city_tax_refund: { title: 'Annual Tax Refund', polarity: 'opportunity' },
  city_small_business_grant: {
    title: 'Small Business Grant',
    polarity: 'opportunity',
  },

  office_furlough: { title: 'Unpaid Furlough', polarity: 'hazard' },
  office_performance_bonux: { title: 'Performance Bonus', polarity: 'opportunity' },
  office_performance_bonus: { title: 'Performance Bonus', polarity: 'opportunity' },
  office_promotion: { title: 'Career Promotion', polarity: 'opportunity' },

  slums_payday_loan: { title: 'Predatory Payday Loan', polarity: 'tradeoff' },
  slums_street_loss: { title: 'Uninsured Cash Loss', polarity: 'hazard' },
  slums_salvage_flip: { title: 'Salvage Resale Flip', polarity: 'opportunity' },

  hospital_er_visit: { title: 'Emergency Room Bill', polarity: 'hazard' },
  hospital_prescription: { title: 'Prescription Co-Pay', polarity: 'hazard' },
  hospital_wellness_rebate: { title: 'Wellness Rebate', polarity: 'opportunity' },

  investment_market_dip: { title: 'Index Market Dip', polarity: 'hazard' },
  investment_dividend: { title: 'ETF Dividend Payout', polarity: 'opportunity' },
  investment_bull_rally: { title: 'Bull Market Rally', polarity: 'opportunity' },
};

export function getEventPreview(
  eventType: string | null,
): EventPreviewMeta | null {
  if (!eventType) return null;
  const known = EVENT_PREVIEW_METADATA[eventType];
  if (known) return known;

  const formatted = eventType
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { title: formatted, polarity: 'tradeoff' };
}
