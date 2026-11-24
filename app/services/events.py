from app.models.enums import DistrictTypes, PersonaTypes 
from app.schemas.game import PlayerActionRequest, PlayerActionResponse, MarketExpenseEvent, UniversityEvent, ExplanationPanel, BankLoanEvent, ResidentialRentEvent, CityCenterEvent, OfficeEvent, SlumsEvent, HospitalEvent, InvestmentEvent
from app.models.player import Player


DISTRICT_LAYOUT: list[list[DistrictTypes]] = [
    [DistrictTypes.UNIVERSITY, DistrictTypes.RESIDENTIAL, DistrictTypes.BANK],
    [DistrictTypes.MARKET, DistrictTypes.CITY_CENTER, DistrictTypes.OFFICE],
    [DistrictTypes.SLUMS, DistrictTypes.HOSPITAL, DistrictTypes.INVESTMENT],
]

DISTRICT_EVENT_POOLS: dict[DistrictTypes, list[str]] = {
    DistrictTypes.MARKET: [
        "market_grocery_inflation",  # Negative: -$150
        "market_side_hustle",        # Positive: +$300
        "market_appliance_repair",   # Negative: -$400
        "market_bulk_discount",      # Positive: +$150
    ],
    DistrictTypes.BANK: [
        "bank_personal_loan",        # Liquidity: +$1000 cash, +$1240 debt
        "bank_savings_interest",     # Positive: +$120
        "bank_overdraft_fee",        # Negative: -$35
    ],
    DistrictTypes.RESIDENTIAL: [
        "residential_monthly_rent",   # Negative: -$300
        "residential_roommate_sublet",# Positive: +$450
        "residential_rent_hike",      # Negative: -$200
    ],
    DistrictTypes.UNIVERSITY: [
        "university_upskill",
        "university_merit_grant",
        "university_student_loan_interest"
    ],
    DistrictTypes.CITY_CENTER: [
        "city_tax_audit",
        "city_tax_refund",
        "city_small_business_grant"
    ],
    DistrictTypes.OFFICE: [
        "office_furlough",
        "office_performance_bonux",
        "office_promotion"
    ],
    DistrictTypes.SLUMS: [
        "slums_payday_loan",
        "slums_street_loss",
        "slums_salvage_flip"
    ],
    DistrictTypes.HOSPITAL: [
        "hospital_er_visit",
        "hospital_prescription",
        "hospital_wellness_rebate"
    ],
    DistrictTypes.INVESTMENT: [
        "investment_market_dip",
        "investment_dividend",
        "investment_bull_rally"
    ]
}

def resolve_tile_event(event_type: str, player: Player):
    # MARKET DISTRICT TILE EVENTS
    if event_type == "market_grocery_inflation":
        return MarketExpenseEvent(
            item_name="Groceries",
            cost=150.0,
            cash_delta=-150.0,
            description="Supply chain disruption caused a sudden grocery inflation spike.",
            explanation=ExplanationPanel(
                title="Consumer Price Inflation",
                concept="Cost of Living Spikes",
                lesson="Inflation increases the cost of everyday non-discretionary necessities like food and toiletries.",
                actionable_takeaway="Keep a monthly buffer in checking so basic necessities don't force you into credit card debt."
            )
        )
    if event_type == "market_side_hustle":
        # Freelancer passive ability: Hustle yields 2x income
        payout = 600.0 if player.persona == PersonaTypes.FREELANCER else 300.0
        return MarketExpenseEvent(
            item_name="Side Hustle Stall",
            cost=0.0,
            cash_delta=payout,
            description=f"Earned ${payout:.0f} running a weekend pop-up stall!",
            explanation=ExplanationPanel(
                title="Active vs. Passive Income",
                concept="Income Diversification",
                lesson="Developing secondary income streams accelerates debt payoff and builds emergency reserves.",
                actionable_takeaway="Invest spare time into high-margin freelance skills to supplement your base salary."
            )
        )
    if event_type == "market_appliance_repair":
        return MarketExpenseEvent(
            item_name="Refrigerator Repair",
            cost=400.0,
            cash_delta=-400.0,
            description="The home refrigerator broke down, requiring emergency compressor repairs.",
            explanation=ExplanationPanel(
                title="Sinking Funds for Durables",
                concept="Unplanned Household Maintenance",
                lesson="Household appliances have finite lifespans; failure to plan for repairs leads to high-interest borrowing.",
                actionable_takeaway="Maintain a dedicated sinking fund for home appliance and vehicle repairs."
            )
        )
    if event_type == "market_bulk_discount":
        return MarketExpenseEvent(
            item_name="Wholesale Co-op Groceries",
            cost=0.0,
            cash_delta=150.0,
            description="Bought household staples in bulk at the co-op warehouse, saving $150!",
            explanation=ExplanationPanel(
                title="Economies of Scale in Budgeting",
                concept="Unit Economics",
                lesson="Purchasing non-perishable goods in bulk lowers per-unit costs and frees up monthly cash flow.",
                actionable_takeaway="Buy non-perishable staples in volume when unit discounts exceed 20%."
            )
        )

    # BANK DISTRICT TILE EVENTS
    if event_type == "bank_personal_loan":
        loan = 1000.0
        rate = 0.08
        return BankLoanEvent(
            loan_amount=loan,
            interest_rate=rate,
            cash_delta=loan,
            debt_delta=loan,
            description=f"Approved for a ${loan:.0f} personal bank credit line at {rate*100:.0f}% interest.",
            explanation=ExplanationPanel(
                title="Installment Credit & Liquidity",
                concept="Principal vs. Interest Rates",
                lesson="A personal bank loan provides cash liquidity, but adds a legal liability that must be serviced with interest.",
                actionable_takeaway="Borrow only what you can comfortably pay off before compound interest penalizes your net worth."
            )
        )
    if event_type == "bank_savings_interest":
        interest = 120.0
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=interest,
            description=f"High-Yield Savings Account (HYSA) dividend payout credited ${interest:.0f}!",
            explanation=ExplanationPanel(
                title="The Power of Compounding APY",
                concept="Annual Percentage Yield (APY)",
                lesson="Cash deposited in high-yield accounts generates passive compounding interest risk-free.",
                actionable_takeaway="Keep your emergency reserves in an HYSA to ensure inflation does not erode your purchasing power."
            )
        )
    if event_type == "bank_overdraft_fee":
        fee = 35.0
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=-fee,
            description=f"Account dropped below minimum threshold: ${fee:.0f} overdraft penalty deducted.",
            explanation=ExplanationPanel(
                title="Banking Fee Structures",
                concept="Overdraft & Minimum Balance Fees",
                lesson="Traditional banks charge predatory fees when balances drop below artificial minimum thresholds.",
                actionable_takeaway="Opt out of automatic overdraft protection and link checking to an HYSA cushion."
            )
        )

    # RESIDENTIAL DISTRICT TILE EVENTS
    if event_type == "residential_monthly_rent":
        # Family persona pays higher rent for larger living space
        rent = 500.0 if player.persona == PersonaTypes.FAMILY else 300.0
        return ResidentialRentEvent(
            rent_amount=rent,
            cash_delta=-rent,
            description=f"Monthly housing payment due: ${rent:.0f} paid to building landlord.",
            explanation=ExplanationPanel(
                title="Fixed Housing Liabilities",
                concept="The 30% Housing Expense Ratio",
                lesson="Housing is typically an individual's largest recurring non-negotiable expense.",
                actionable_takeaway="Keep total housing costs under 30% of gross monthly income to avoid becoming 'house-poor'."
            )
        )
    if event_type == "residential_roommate_sublet":
        sublet = 450.0
        return ResidentialRentEvent(
            rent_amount=0.0,
            cash_delta=sublet,
            description=f"Sublet your spare room on a lease agreement, collecting ${sublet:.0f} in rental income!",
            explanation=ExplanationPanel(
                title="House Hacking & Cost Offsetting",
                concept="Offsetting Fixed Housing Liabilities",
                lesson="Sharing residential living space directly slashes your largest monthly expense.",
                actionable_takeaway="House hacking early in your career unlocks hundreds of dollars in investable cash flow."
            )
        )
    if event_type == "residential_rent_hike":
        hike = 200.0
        return ResidentialRentEvent(
            rent_amount=hike,
            cash_delta=-hike,
            description=f"Neighborhood property valuation increase triggered a sudden ${hike:.0f} monthly lease hike.",
            explanation=ExplanationPanel(
                title="Tenant Exposure to Real Estate Inflation",
                concept="Lease Escalation Clauses",
                lesson="Renters do not capture property appreciation; instead, landlords pass tax and valuation hikes onto tenants.",
                actionable_takeaway="Build an emergency savings cushion to withstand lease renewal price increases."
            )
        )
    
    # UNIVERSITY DISTRICT TILE EVENTS
    if event_type == "university_upskill":
        is_grad = player.persona == PersonaTypes.FRESH_GRADUATE
        tuition = 400.0 if is_grad else 800.0
        raise_amount = 500.0 if is_grad else 300.0
        return UniversityEvent(
            program_field="Career Upskill Certificate",
            cash_delta=-tuition,
            income_delta=raise_amount,
            description=(
                f"Completed an upskill certificate for ${tuition:.0f} tuition, "
                f"permanently boosting per-turn income by +${raise_amount:.0f}!"
            ),
            explanation=ExplanationPanel(
                title="Return on Investment (ROI) in Human Capital",
                concept="Earning Power Compounding",
                lesson="Spending cash upfront on high-demand skills permanently raises your recurring income stream, paying back the tuition over just a few turns.",
                actionable_takeaway="Evaluate education expenses by payback period: how many paychecks will the raise take to recover the tuition cost?",
            ),
        )
    if event_type == "university_merit_grant":
        grant = 500.0
        return UniversityEvent(
            program_field="Academic Research Stipend",
            cash_delta=grant,
            description=f"Awarded a ${grant:.0f} university merit grant for research work!",
            explanation=ExplanationPanel(
                title="Non-Dilutive Education Funding",
                concept="Grants & Scholarships vs. Loans",
                lesson="Unlike student loans, grants and stipends inject cash without adding principal debt or future interest obligations.",
                actionable_takeaway="Exhaust grants, stipends, and employer tuition reimbursement before taking on student debt.",
            ),
        )
    if event_type == "university_student_loan_interest":
        interest_hit = 250.0 if player.debt > 0 else 0.0
        return UniversityEvent(
            program_field="Student Loan Servicing",
            debt_delta=interest_hit,
            description=(
                f"Unpaid student loan interest capitalized, adding ${interest_hit:.0f} to your debt balance."
                if interest_hit > 0
                else "No outstanding student debt—avoided loan interest capitalization!"
            ),
            explanation=ExplanationPanel(
                title="Understanding Interest Capitalization",
                concept="Unsubsidized Loan Accrual",
                lesson="When accrued interest goes unpaid, it capitalizes—meaning it is added to your principal balance and you begin paying interest on interest.",
                actionable_takeaway="Making small interest-only payments during grace periods stops runaway debt compounding.",
            ),
        )

    # CITY CENTER DISTRICT TILE EVENTS
    if event_type == "city_tax_audit":
        penalty = 500.0
        return CityCenterEvent(
            category="Taxation",
            cash_delta=-penalty,
            description=f"Municipal tax audit disallowed a deduction, resulting in a ${penalty:.0f} penalty.",
            explanation=ExplanationPanel(
                title="Tax Compliance & Record Keeping",
                concept="Audit Risk & Documentation",
                lesson="Claiming unsubstantiated deductions exposes you to back taxes, interest, and accuracy penalties.",
                actionable_takeaway="Keep organized receipts and separate personal vs. business accounts to stay audit-proof.",
            ),
        )
    if event_type == "city_tax_refund":
        # Family passive ability: Child Tax Credit doubles refund
        is_family = player.persona == PersonaTypes.FAMILY
        refund = 1200.0 if is_family else 600.0
        return CityCenterEvent(
            category="Tax Credit",
            cash_delta=refund,
            description=(
                f"Child Tax Credit boosted your annual tax refund to ${refund:.0f}!"
                if is_family
                else f"Annual tax filing completed—received a ${refund:.0f} tax refund!"
            ),
            explanation=ExplanationPanel(
                title="Tax Credits vs. Tax Deductions",
                concept="Dollar-for-Dollar Tax Reduction",
                lesson="A tax credit directly reduces your tax bill dollar-for-dollar, making it far more valuable than a deduction of the same amount.",
                actionable_takeaway="Review eligible credits (child, education, retirement saver's) every year before filing.",
            ),
        )
    if event_type == "city_small_business_grant":
        grant = 1000.0
        return CityCenterEvent(
            category="Municipal Grant",
            cash_delta=grant,
            description=f"Awarded a ${grant:.0f} local economic development grant!",
            explanation=ExplanationPanel(
                title="Public Grants & Non-Debt Capital",
                concept="Non-Dilutive Stimulus",
                lesson="Municipal grants inject capital into local workers and entrepreneurs without requiring repayment or equity.",
                actionable_takeaway="Check city and state economic portals for training stipends and micro-grants you qualify for.",
            ),
        )

    # OFFICE DISTRICT TILE EVENTS
    if event_type == "office_furlough":
        loss = 600.0
        return OfficeEvent(
            role_impact="Temporary Unpaid Leave",
            cash_delta=-loss,
            description=f"Corporate restructuring triggered a short unpaid furlough, costing ${loss:.0f}.",
            explanation=ExplanationPanel(
                title="Income Interruption Risk",
                concept="Emergency Fund Sizing",
                lesson="Even stable salaried jobs carry sudden layoff or furlough risk during economic downturns.",
                actionable_takeaway="Build 3–6 months of essential living expenses in liquid cash to survive income shocks.",
            ),
        )
    if event_type == "office_performance_bonus":
        # Freelancer passive ability: Hustle yields 2x payout
        payout = 1600.0 if player.persona == PersonaTypes.FREELANCER else 800.0
        return OfficeEvent(
            role_impact="Merit Bonus",
            cash_delta=payout,
            description=f"Strong quarterly delivery earned a ${payout:.0f} performance bonus!",
            explanation=ExplanationPanel(
                title="Managing Variable Compensation",
                concept="Windfall Allocation",
                lesson="Bonuses are irregular income; treating them as permanent lifestyle money leads to lifestyle creep.",
                actionable_takeaway="Direct at least 50% of any bonus toward high-interest debt or long-term investments.",
            ),
        )
    if event_type == "office_promotion":
        raise_amount = 400.0
        return OfficeEvent(
            role_impact="Senior Promotion",
            income_delta=raise_amount,
            description=f"Promoted to a senior role! Per-turn income permanently increased by +${raise_amount:.0f}.",
            explanation=ExplanationPanel(
                title="Compounding Career Earnings",
                concept="Base Salary Trajectory",
                lesson="A permanent raise compounds every single pay period for the rest of your career—far outperforming one-time bonuses.",
                actionable_takeaway="Negotiate base salary raises and invest the surplus before your fixed expenses grow.",
            ),
        )

    # SLUMS DISTRICT TILE EVENTS
    if event_type == "slums_payday_loan":
        # Debt Survivor passive ability: Street Smart immunity
        if player.persona == PersonaTypes.DEBT_SURVIVOR:
            return SlumsEvent(
                risk_level="High (Avoided)",
                cash_delta=0.0,
                debt_delta=0.0,
                description="Street Smart instincts kicked in—you spotted the 400% APR payday loan trap and walked away!",
                explanation=ExplanationPanel(
                    title="Avoiding Predatory Lending",
                    concept="Annual Percentage Rate (APR) Traps",
                    lesson="Payday lenders charge effective APRs exceeding 300%–400%, trapping borrowers in a rollover debt spiral.",
                    actionable_takeaway="Never sign a short-term payday loan; use credit unions or employer advances instead.",
                ),
            )
        return SlumsEvent(
            risk_level="Extreme",
            cash_delta=300.0,
            debt_delta=600.0,
            description="Trapped by a predatory payday lender: received $300 cash but took on $600 in high-interest debt!",
            explanation=ExplanationPanel(
                title="The Predatory Payday Loan Spiral",
                concept="Usurious Debt Mechanics",
                lesson="Borrowing $300 only to owe $600 immediately destroys net worth and compounds rapidly if unpaid.",
                actionable_takeaway="Prioritize paying off predatory debt first (the Debt Avalanche method) before investing.",
            ),
        )
    if event_type == "slums_street_loss":
        loss = 200.0
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=-loss,
            description=f"Uninsured cash loss in a high-risk neighborhood cost you ${loss:.0f}.",
            explanation=ExplanationPanel(
                title="Liquidity & Security Risk",
                concept="Cash Custody & FDIC Protection",
                lesson="Holding unprotected physical cash carries theft and loss risk with zero recovery recourse.",
                actionable_takeaway="Keep only small daily spending money in cash; store reserves in insured bank accounts.",
            ),
        )
    if event_type == "slums_salvage_flip":
        profit = 500.0
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=profit,
            description=f"Spotted undervalued goods at a street auction and flipped them for +${profit:.0f} profit!",
            explanation=ExplanationPanel(
                title="Arbitrage & Value Creation",
                concept="Buying Below Intrinsic Value",
                lesson="Profit is often made on the buy side when you recognize mispriced assets others overlook.",
                actionable_takeaway="Research market prices carefully before buying or reselling second-hand goods.",
            ),
        )

    # HOSPITAL DISTRICT TILE EVENTS
    if event_type == "hospital_er_visit":
        bill = 1200.0
        return HospitalEvent(
            procedure="Emergency Room Care",
            cash_delta=-bill,
            description=f"Unexpected out-of-network emergency room visit billed ${bill:.0f}.",
            explanation=ExplanationPanel(
                title="Medical Debt & Insurance Deductibles",
                concept="Catastrophic Financial Risk",
                lesson="Unplanned medical emergencies are the #1 cause of personal bankruptcy for people without emergency reserves.",
                actionable_takeaway="Always verify in-network coverage and maintain a dedicated health/emergency reserve.",
            ),
        )
    if event_type == "hospital_prescription":
        cost = 300.0
        return HospitalEvent(
            procedure="Specialty Prescription",
            cash_delta=-cost,
            description=f"Specialty prescription refill cost ${cost:.0f} out-of-pocket.",
            explanation=ExplanationPanel(
                title="Managing Healthcare Costs",
                concept="Generic vs. Brand-Name Drugs",
                lesson="Out-of-pocket medication costs can quietly drain monthly cash flow if not budgeted.",
                actionable_takeaway="Ask pharmacists for FDA-approved generic equivalents and compare cash vs. insurance pricing.",
            ),
        )
    if event_type == "hospital_wellness_rebate":
        rebate = 200.0
        return HospitalEvent(
            procedure="Preventive Checkup",
            cash_delta=rebate,
            description=f"Completed an annual preventive checkup and earned a ${rebate:.0f} insurance wellness rebate!",
            explanation=ExplanationPanel(
                title="Preventive Care Economics",
                concept="Risk Mitigation Incentives",
                lesson="Insurers reward preventive care because catching issues early avoids catastrophic future bills.",
                actionable_takeaway="Take advantage of free annual checkups and employer wellness incentives.",
            ),
        )

    # INVESTMENT DISTRICT TILE EVENTS
    if event_type == "investment_market_dip":
        dip = 600.0
        return InvestmentEvent(
            asset_class="Broad Equity Index",
            cash_delta=-dip,
            description=f"A sudden market correction trimmed ${dip:.0f} from your liquid investment position.",
            explanation=ExplanationPanel(
                title="Market Volatility & Sequence Risk",
                concept="Unrealized vs. Realized Losses",
                lesson="Stock markets experience regular 10%–20% corrections; panic-selling during a dip locks in permanent losses.",
                actionable_takeaway="Never invest money you need within the next 1–3 years into volatile equities.",
            ),
        )
    if event_type == "investment_dividend":
        payout = 350.0
        return InvestmentEvent(
            asset_class="Dividend ETF",
            cash_delta=payout,
            description=f"Quarterly dividend distribution credited +${payout:.0f} in passive cash flow!",
            explanation=ExplanationPanel(
                title="Passive Income & Dividend Yield",
                concept="Cash-Flowing Assets",
                lesson="Dividend-paying companies share profits directly with shareholders, generating income without selling shares.",
                actionable_takeaway="Reinvest dividends early in life (DRIP) to accelerate long-term compounding.",
            ),
        )
    if event_type == "investment_bull_rally":
        gain = 1000.0
        return InvestmentEvent(
            asset_class="S&P 500 Index Fund",
            cash_delta=gain,
            description=f"Strong bull market rally generated +${gain:.0f} in capital gains!",
            explanation=ExplanationPanel(
                title="Capital Appreciation & Compounding",
                concept="Time in the Market",
                lesson="Broad low-cost index funds historically grow wealth over time by capturing corporate earnings growth.",
                actionable_takeaway="Consistent, automated investing beats trying to time market highs and lows.",
            ),
        )
    
    return None