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
  towerHeight: number;
}

export const DISTRICT_METADATA: Record<DistrictType, DistrictMetadata> = {
  university: {
    id: 'university',
    name: 'University',
    monumentName: 'Founders Clocktower',
    theme: 'Education, student loans, merit grants, and permanent upskilling.',
    washClass: 'district-wash-university',
    badgeColor: '#5B76B5',
    towerHeight: 128,
  },
  residential: {
    id: 'residential',
    name: 'Residential',
    monumentName: 'Heritage Commons',
    theme: 'Monthly rent, lease hikes, and house-hacking sublet income.',
    washClass: 'district-wash-residential',
    badgeColor: '#B57B4C',
    towerHeight: 20,
  },
  bank: {
    id: 'bank',
    name: 'Bank',
    monumentName: 'Reserve Vault',
    theme: 'Personal credit lines, high-yield savings APY, and overdraft fees.',
    washClass: 'district-wash-bank',
    badgeColor: '#2E8B6B',
    towerHeight: 50,
  },
  market: {
    id: 'market',
    name: 'Market',
    monumentName: 'Grand Arcade',
    theme: 'Grocery inflation, appliance repairs, bulk savings, and side hustles.',
    washClass: 'district-wash-market',
    badgeColor: '#C2922B',
    towerHeight: 52,
  },
  city_center: {
    id: 'city_center',
    name: 'City Center',
    monumentName: 'Civic Rotunda',
    theme: 'Tax audits, annual refunds, Child Tax Credits, and civic grants.',
    washClass: 'district-wash-city-center',
    badgeColor: '#3368A0',
    towerHeight: 192,
  },
  office: {
    id: 'office',
    name: 'Office',
    monumentName: 'Commerce Spire',
    theme: 'Furloughs, merit bonuses, and permanent career promotions.',
    washClass: 'district-wash-office',
    badgeColor: '#4A89AA',
    towerHeight: 108,
  },
  slums: {
    id: 'slums',
    name: 'Slums',
    monumentName: 'Crossroads Alley',
    theme: 'Predatory payday loans, uninsured cash loss, and salvage flips.',
    washClass: 'district-wash-slums',
    badgeColor: '#6B7280',
    towerHeight: 6,
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital',
    monumentName: 'Memorial Clinic',
    theme: 'ER medical bills, prescription costs, and preventive wellness rebates.',
    washClass: 'district-wash-hospital',
    badgeColor: '#3A9478',
    towerHeight: 74,
  },
  investment: {
    id: 'investment',
    name: 'Investment',
    monumentName: 'Exchange Hall',
    theme: 'Index market dips, dividend ETF payouts, and bull market rallies.',
    washClass: 'district-wash-investment',
    badgeColor: '#66A3BF',
    towerHeight: 164,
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
  // Market (8)
  market_grocery_inflation: { title: 'Grocery Inflation', polarity: 'hazard' },
  market_side_hustle: { title: 'Weekend Side Hustle', polarity: 'opportunity' },
  market_appliance_repair: { title: 'Appliance Repair', polarity: 'hazard' },
  market_bulk_discount: { title: 'Wholesale Bulk Buy', polarity: 'opportunity' },
  market_warehouse_membership: { title: 'Warehouse Club Card', polarity: 'tradeoff' },
  market_buy_now_pay_later: { title: 'BNPL Installment Plan', polarity: 'tradeoff' },
  market_meal_prep_setup: { title: 'Meal Prep Gear', polarity: 'tradeoff' },
  market_used_equipment_flip: { title: 'Used Equipment Flip', polarity: 'tradeoff' },

  // Bank (8)
  bank_personal_loan: { title: 'Personal Credit Line', polarity: 'tradeoff' },
  bank_savings_interest: { title: 'High-Yield Savings APY', polarity: 'opportunity' },
  bank_overdraft_fee: { title: 'Overdraft Fee', polarity: 'hazard' },
  bank_wire_fraud_scam: { title: 'Wire Fraud Scam', polarity: 'hazard' },
  bank_debt_refinance_fee: { title: 'Debt Refinance', polarity: 'tradeoff' },
  bank_balance_transfer_card: { title: '0% Balance Transfer', polarity: 'tradeoff' },
  bank_auto_loan_financing: { title: 'Auto Loan Financing', polarity: 'tradeoff' },
  bank_secured_credit_builder: { title: 'Credit-Builder Deposit', polarity: 'tradeoff' },

  // Residential (8)
  residential_monthly_rent: { title: 'Monthly Rent Due', polarity: 'hazard' },
  residential_roommate_sublet: { title: 'Roommate Sublet', polarity: 'opportunity' },
  residential_rent_hike: { title: 'Lease Renewal Hike', polarity: 'hazard' },
  residential_energy_retrofit: { title: 'Energy Retrofit', polarity: 'tradeoff' },
  residential_home_office_setup: { title: 'Home Office Setup', polarity: 'tradeoff' },
  residential_security_deposit: { title: 'Lease Balance Settlement', polarity: 'tradeoff' },
  residential_heloc_draw: { title: 'Home Equity Credit Line', polarity: 'tradeoff' },
  residential_downsize_move: { title: 'Downsize Move', polarity: 'tradeoff' },

  // University (8)
  university_upskill: { title: 'Career Upskill', polarity: 'tradeoff' },
  university_merit_grant: { title: 'Merit Grant', polarity: 'opportunity' },
  university_student_loan_interest: {
    title: 'Student Loan Interest',
    polarity: 'hazard',
  },
  university_industry_cert: { title: 'Industry Certification', polarity: 'tradeoff' },
  university_bootcamp_loan: { title: 'Bootcamp Loan', polarity: 'tradeoff' },
  university_paid_research_assist: { title: 'Paid Research Team', polarity: 'tradeoff' },
  university_loan_forbearance: { title: 'Loan Forbearance', polarity: 'tradeoff' },
  university_alumni_workshop: { title: 'Alumni Career Summit', polarity: 'tradeoff' },

  // City Center (8)
  city_tax_audit: { title: 'Municipal Tax Audit', polarity: 'hazard' },
  city_tax_refund: { title: 'Annual Tax Refund', polarity: 'opportunity' },
  city_small_business_grant: {
    title: 'Small Business Grant',
    polarity: 'opportunity',
  },
  city_cpa_tax_filing: { title: 'CPA Tax Review', polarity: 'tradeoff' },
  city_business_license: { title: 'City Business Permit', polarity: 'tradeoff' },
  city_transit_annual_pass: { title: 'Annual Transit Pass', polarity: 'tradeoff' },
  city_irs_payment_plan: { title: 'Tax Payment Plan', polarity: 'tradeoff' },
  city_civic_bond_purchase: { title: 'City Civic Bonds', polarity: 'tradeoff' },

  // Office (8)
  office_furlough: { title: 'Unpaid Furlough', polarity: 'hazard' },
  office_performance_bonux: { title: 'Performance Bonus', polarity: 'opportunity' },
  office_performance_bonus: { title: 'Performance Bonus', polarity: 'opportunity' },
  office_promotion: { title: 'Career Promotion', polarity: 'opportunity' },
  office_401k_contribution: { title: '401(k) Employer Match', polarity: 'tradeoff' },
  office_commuter_car_lease: { title: 'Commuter Car Lease', polarity: 'tradeoff' },
  office_executive_coaching: { title: 'Executive Coaching', polarity: 'tradeoff' },
  office_overtime_burnout: { title: 'Heavy Overtime', polarity: 'tradeoff' },
  office_relocation_package: { title: 'Job Relocation', polarity: 'tradeoff' },

  // Slums (8)
  slums_payday_loan: { title: 'Predatory Payday Loan', polarity: 'tradeoff' },
  slums_street_loss: { title: 'Uninsured Cash Loss', polarity: 'hazard' },
  slums_salvage_flip: { title: 'Salvage Resale Flip', polarity: 'opportunity' },
  slums_uninsured_theft: { title: 'Uninsured Gear Theft', polarity: 'hazard' },
  slums_pawn_shop_collateral: { title: 'Pawn Shop Loan', polarity: 'tradeoff' },
  slums_debt_collector_settlement: { title: 'Debt Settlement', polarity: 'tradeoff' },
  slums_cash_gig_under_table: { title: 'Off-Books Cash Gig', polarity: 'tradeoff' },
  slums_title_loan_advance: { title: 'Car Title Loan', polarity: 'tradeoff' },

  // Hospital (8)
  hospital_er_visit: { title: 'Emergency Room Bill', polarity: 'hazard' },
  hospital_prescription: { title: 'Prescription Co-Pay', polarity: 'hazard' },
  hospital_wellness_rebate: { title: 'Wellness Rebate', polarity: 'opportunity' },
  hospital_medical_payment_plan: { title: 'Hospital Payment Plan', polarity: 'tradeoff' },
  hospital_preventive_checkup: { title: 'Preventive Screening', polarity: 'tradeoff' },
  hospital_bill_negotiation: { title: 'Medical Bill Audit', polarity: 'tradeoff' },
  hospital_hsa_contribution: { title: 'HSA Contribution', polarity: 'tradeoff' },
  hospital_dental_financing: { title: 'Dental Financing', polarity: 'tradeoff' },

  // Investment (7)
  investment_market_dip: { title: 'Index Market Dip', polarity: 'hazard' },
  investment_dividend: { title: 'ETF Dividend Payout', polarity: 'opportunity' },
  investment_bull_rally: { title: 'Bull Market Rally', polarity: 'opportunity' },
  investment_ipo_windfall: { title: 'IPO Windfall', polarity: 'opportunity' },
  investment_index_etf_buy: { title: 'Total Market ETF Buy', polarity: 'tradeoff' },
  investment_margin_leverage: { title: 'Margin Brokerage Loan', polarity: 'tradeoff' },
  investment_rental_reit_stake: { title: 'Rental REIT Stake', polarity: 'tradeoff' },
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
