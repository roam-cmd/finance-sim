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
        # Existing (4)
        "market_grocery_inflation",       # Hazard: -$150 cash
        "market_side_hustle",             # Leverage: +$300 cash
        "market_appliance_repair",        # Hazard: -$400 cash
        "market_bulk_discount",           # Leverage: +$150 cash
        # New (+4 Trade-Offs)
        "market_warehouse_membership",    # Trade-Off: -$120 cash, +$75/turn savings (income_delta)
        "market_buy_now_pay_later",       # Trade-Off: +$250 cash liquidity, +$320 debt
        "market_meal_prep_setup",         # Trade-Off: -$200 cash upfront, +$100/turn (income_delta)
        "market_used_equipment_flip",     # Trade-Off: -$300 cash, +$150/turn hustle capacity
    ],
    DistrictTypes.BANK: [
        # Existing (3)
        "bank_personal_loan",             # Trade-Off: +$1000 cash, +$1240 debt
        "bank_savings_interest",          # Leverage: +$120 cash
        "bank_overdraft_fee",             # Hazard: -$35 cash
        # New (+5: 1 Hazard, 4 Trade-Offs)
        "bank_wire_fraud_scam",           # Hazard: -$350 cash (unrecovered transfer)
        "bank_debt_refinance_fee",        # Trade-Off: -$400 closing fee, -$1200 principal debt
        "bank_balance_transfer_card",     # Trade-Off: -$150 transfer fee, -$600 debt
        "bank_auto_loan_financing",       # Trade-Off: +$800 cash, +$950 debt
        "bank_secured_credit_builder",    # Trade-Off: -$500 deposit, +$150/turn credit savings
    ],
    DistrictTypes.RESIDENTIAL: [
        # Existing (3)
        "residential_monthly_rent",       # Hazard: -$300 cash
        "residential_roommate_sublet",    # Leverage: +$450 cash
        "residential_rent_hike",          # Hazard: -$200 cash
        # New (+5 Trade-Offs)
        "residential_energy_retrofit",    # Trade-Off: -$500 cash, +$150/turn utility savings
        "residential_home_office_setup",  # Trade-Off: -$450 cash, +$200/turn remote earning boost
        "residential_security_deposit",   # Trade-Off: -$600 cash now, -$900 housing liability/debt
        "residential_heloc_draw",         # Trade-Off: +$1200 cash, +$1400 debt (home equity line)
        "residential_downsize_move",      # Trade-Off: -$350 moving cost, +$250/turn rent relief
    ],
    DistrictTypes.UNIVERSITY: [
        # Existing (3)
        "university_upskill",             # Trade-Off: -$800 cash, +$300/turn income
        "university_merit_grant",         # Leverage: +$500 cash
        "university_student_loan_interest", # Hazard: +$250 debt
        # New (+5 Trade-Offs)
        "university_industry_cert",       # Trade-Off: -$400 cash, +$180/turn income
        "university_bootcamp_loan",       # Trade-Off: +$1200 debt, +$400/turn income
        "university_paid_research_assist",# Trade-Off: -$150 supplies, +$200/turn stipend
        "university_loan_forbearance",    # Trade-Off: +$350 cash relief, +$500 capitalized debt
        "university_alumni_workshop",     # Trade-Off: -$250 ticket, +$120/turn career network
    ],
    DistrictTypes.CITY_CENTER: [
        # Existing (3)
        "city_tax_audit",                 # Hazard: -$500 cash
        "city_tax_refund",                # Leverage: +$600 cash
        "city_small_business_grant",      # Leverage: +$1000 cash
        # New (+5 Trade-Offs)
        "city_cpa_tax_filing",            # Trade-Off: -$300 CPA fee, -$900 tax debt
        "city_business_license",          # Trade-Off: -$350 permit fee, +$200/turn side income
        "city_transit_annual_pass",       # Trade-Off: -$400 cash, +$140/turn commute savings
        "city_irs_payment_plan",          # Trade-Off: +$500 cash kept, +$620 tax debt
        "city_civic_bond_purchase",       # Trade-Off: -$600 cash, +$180/turn municipal yield
    ],
    DistrictTypes.OFFICE: [
        # Existing (3)
        "office_furlough",                # Hazard: -$600 cash
        "office_performance_bonus",       # Leverage: +$800 cash (fixed typo from bonux)
        "office_promotion",               # Leverage: +$400/turn income
        # New (+5 Trade-Offs)
        "office_401k_contribution",       # Trade-Off: -$400 cash, +$200/turn employer match yield
        "office_commuter_car_lease",      # Trade-Off: +$600 cash saved, +$780 lease debt
        "office_executive_coaching",      # Trade-Off: -$500 cash, +$250/turn salary growth
        "office_overtime_burnout",        # Trade-Off: +$650 cash, +$300 medical/stress debt
        "office_relocation_package",      # Trade-Off: -$700 moving cost, +$350/turn pay bump
    ],
    DistrictTypes.SLUMS: [
        # Existing (3)
        "slums_payday_loan",              # Trade-Off: +$300 cash, +$600 debt
        "slums_street_loss",              # Hazard: -$200 cash
        "slums_salvage_flip",             # Leverage: +$500 cash
        # New (+5: 1 Hazard, 4 Trade-Offs)
        "slums_uninsured_theft",          # Hazard: -$450 cash
        "slums_pawn_shop_collateral",     # Trade-Off: +$400 cash, +$560 debt
        "slums_debt_collector_settlement",# Trade-Off: -$600 cash, -$1800 delinquent debt
        "slums_cash_gig_under_table",     # Trade-Off: +$500 cash, +$350 tax liability debt
        "slums_title_loan_advance",       # Trade-Off: +$700 cash, +$1100 debt
    ],
    DistrictTypes.HOSPITAL: [
        # Existing (3)
        "hospital_er_visit",              # Hazard: -$1200 cash or debt
        "hospital_prescription",          # Hazard: -$300 cash
        "hospital_wellness_rebate",       # Leverage: +$200 cash
        # New (+5 Trade-Offs)
        "hospital_medical_payment_plan",  # Trade-Off: +$500 cash preserved, +$600 medical debt
        "hospital_preventive_checkup",    # Trade-Off: -$180 cash, +$90/turn lower health drag
        "hospital_bill_negotiation",      # Trade-Off: -$250 advocate fee, -$1000 medical debt
        "hospital_hsa_contribution",      # Trade-Off: -$350 cash, +$130/turn tax-free shield
        "hospital_dental_financing",      # Trade-Off: +$400 cash kept, +$520 care-credit debt
    ],
    DistrictTypes.INVESTMENT: [
        # Existing (3)
        "investment_market_dip",          # Hazard: -$600 cash/value
        "investment_dividend",            # Leverage: +$350 cash
        "investment_bull_rally",          # Leverage: +$1000 cash
        # New (+4: 1 Leverage, 3 Trade-Offs)
        "investment_ipo_windfall",        # Leverage: +$750 cash
        "investment_index_etf_buy",       # Trade-Off: -$800 cash, +$260/turn passive yield
        "investment_margin_leverage",     # Trade-Off: +$1000 cash, +$1250 margin debt
        "investment_rental_reit_stake",   # Trade-Off: -$1000 cash, +$320/turn passive yield
    ],
}


def resolve_tile_event(event_type: str, player: Player):
    # =========================================================================
    # MARKET DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "market_grocery_inflation":
        return MarketExpenseEvent(
            item_name="Groceries",
            cost=150.0,
            cash_delta=-150.0,
            description="Food prices jumped this month, adding $150 to your grocery bill.",
            explanation=ExplanationPanel(
                title="Rising Grocery Prices",
                concept="Inflation",
                lesson="When everyday prices rise, the same paycheck buys less food and essentials than it used to.",
                actionable_takeaway="Keep a small buffer in your checking account so higher grocery bills don't push you onto a credit card.",
            ),
        )
    if event_type == "market_side_hustle":
        payout = 600.0 if player.persona == PersonaTypes.FREELANCER else 300.0
        return MarketExpenseEvent(
            item_name="Side Hustle Stall",
            cost=0.0,
            cash_delta=payout,
            description=f"Earned ${payout:.0f} running a weekend pop-up stall!",
            explanation=ExplanationPanel(
                title="Extra Weekend Income",
                concept="Second Income Stream",
                lesson="Earning money outside your main job gives you extra cash to pay off debt faster or grow your savings.",
                actionable_takeaway="Use side-hustle money to wipe out high-interest debt or build your emergency fund instead of raising your daily spending.",
            ),
        )
    if event_type == "market_appliance_repair":
        return MarketExpenseEvent(
            item_name="Refrigerator Repair",
            cost=400.0,
            cash_delta=-400.0,
            description="Your refrigerator broke down and needed a $400 emergency repair.",
            explanation=ExplanationPanel(
                title="Surprise Home Repairs",
                concept="Repair Savings (Sinking Fund)",
                lesson="Appliances and cars always wear out eventually—if you don't save a little each month, repairs force you into debt.",
                actionable_takeaway="Set aside a small monthly 'things break' fund so surprise repairs are annoying, not a crisis.",
            ),
        )
    if event_type == "market_bulk_discount":
        return MarketExpenseEvent(
            item_name="Wholesale Co-op Groceries",
            cost=0.0,
            cash_delta=150.0,
            description="Bought household staples in bulk at the co-op and saved $150!",
            explanation=ExplanationPanel(
                title="Buying in Bulk",
                concept="Lower Cost Per Item",
                lesson="Buying non-perishable items like rice, soap, or paper goods in larger packs cuts what you pay per unit.",
                actionable_takeaway="Only buy in bulk for things you actually finish before they expire.",
            ),
        )
    if event_type == "market_warehouse_membership":
        return MarketExpenseEvent(
            item_name="Warehouse Club Card",
            cost=120.0,
            cash_delta=-120.0,
            income_delta=75.0,
            description="Paid $120 for a wholesale club membership, saving +$75/turn on essentials.",
            explanation=ExplanationPanel(
                title="Upfront Fee for Ongoing Savings",
                concept="Break-Even Point",
                lesson="Paying an annual fee only makes sense if the money you save over time is bigger than the fee itself.",
                actionable_takeaway="Before paying for any membership, check how many months it takes for your savings to pay back the fee.",
            ),
        )
    if event_type == "market_buy_now_pay_later":
        return MarketExpenseEvent(
            item_name="BNPL Installment Plan",
            cost=320.0,
            cash_delta=250.0,
            debt_delta=320.0,
            description="Used Buy-Now-Pay-Later to keep $250 in cash today, adding $320 in installment debt.",
            explanation=ExplanationPanel(
                title="Buy Now, Pay Later",
                concept="Hidden Installment Debt",
                lesson="Splitting purchases into small payments feels painless today, but late fees and stacked plans quickly turn into real debt.",
                actionable_takeaway="Treat Buy-Now-Pay-Later like a loan—if you wouldn't buy it in cash, skip it.",
            ),
        )
    if event_type == "market_meal_prep_setup":
        return MarketExpenseEvent(
            item_name="Kitchen & Meal Prep Gear",
            cost=200.0,
            cash_delta=-200.0,
            income_delta=100.0,
            description="Spent $200 on meal-prep containers and cookware, cutting food costs by +$100/turn.",
            explanation=ExplanationPanel(
                title="Cooking vs. Takeout",
                concept="Daily Spending Habits",
                lesson="A small upfront spend on cooking gear can save hundreds every month compared to ordering delivery.",
                actionable_takeaway="Look at your recurring weekly habits—small daily savings add up faster than one-time coupons.",
            ),
        )
    if event_type == "market_used_equipment_flip":
        return MarketExpenseEvent(
            item_name="Resale Tools & Inventory",
            cost=300.0,
            cash_delta=-300.0,
            income_delta=150.0,
            description="Invested $300 in used tools to repair and resell items, adding +$150/turn.",
            explanation=ExplanationPanel(
                title="Buying Tools That Earn Money",
                concept="Productive Assets",
                lesson="Spending cash on tools or inventory that generate steady income is very different from buying things that just lose value.",
                actionable_takeaway="Before spending a chunk of cash, ask: will this put money back in my pocket later?",
            ),
        )

    # =========================================================================
    # BANK DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "bank_personal_loan":
        return BankLoanEvent(
            loan_amount=1000.0,
            interest_rate=0.24,
            cash_delta=1000.0,
            debt_delta=1240.0,
            description="Took a $1,000 personal bank loan, adding $1,240 in principal and interest debt.",
            explanation=ExplanationPanel(
                title="Personal Loans & Interest",
                concept="Borrowing Costs Money",
                lesson="A loan gives you cash right now, but you always pay back more than you borrowed because of interest.",
                actionable_takeaway="Only borrow when the cash solves a true emergency or earns back more than the interest rate.",
            ),
        )
    if event_type == "bank_savings_interest":
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=120.0,
            description="Your High-Yield Savings Account paid out $120 in interest!",
            explanation=ExplanationPanel(
                title="Earning Interest on Savings",
                concept="High-Yield Savings (APY)",
                lesson="A high-yield savings account pays you steady interest just for keeping your emergency cash parked safely.",
                actionable_takeaway="Move idle savings out of 0.01% accounts into a high-yield savings account so your money works for you.",
            ),
        )
    if event_type == "bank_overdraft_fee":
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=-35.0,
            description="Your checking balance dipped too low and triggered a $35 overdraft fee.",
            explanation=ExplanationPanel(
                title="Bank Overdraft Fees",
                concept="Avoidable Account Fees",
                lesson="Banks charge steep fees when a payment goes through with too little money in your account.",
                actionable_takeaway="Turn off overdraft 'protection' or keep a small buffer in checking so one bill doesn't trigger extra fees.",
            ),
        )
    if event_type == "bank_wire_fraud_scam":
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=-350.0,
            description="Fell for a fake bank alert and lost $350 in an irreversible transfer.",
            explanation=ExplanationPanel(
                title="Bank Transfer Scams",
                concept="Fraud Protection",
                lesson="Unlike credit cards, direct bank transfers and instant payment apps are almost impossible to reverse once sent.",
                actionable_takeaway="Never click links in urgent bank texts—call the number on the back of your card directly.",
            ),
        )
    if event_type == "bank_debt_refinance_fee":
        debt_cut = min(player.debt, 1200.0)
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.06,
            cash_delta=-400.0,
            debt_delta=-debt_cut,
            description=(
                f"Paid a $400 closing fee to refinance your loans, cutting ${debt_cut:.0f} off your debt!"
                if debt_cut > 0
                else "Paid $400 for a refinance review, though you had no debt left to cut."
            ),
            explanation=ExplanationPanel(
                title="Refinancing Expensive Debt",
                concept="Trading Fees for Lower Debt",
                lesson="Paying a modest upfront fee to replace high-interest loans with a cheaper one can save thousands over time.",
                actionable_takeaway="Compare the upfront fee against the total debt or interest you save before refinancing.",
            ),
        )
    if event_type == "bank_balance_transfer_card":
        debt_cut = min(player.debt, 600.0)
        return BankLoanEvent(
            loan_amount=0.0,
            interest_rate=0.0,
            cash_delta=-150.0,
            debt_delta=-debt_cut,
            description=(
                f"Paid a $150 transfer fee to move high-APR debt to a 0% promo card, trimming ${debt_cut:.0f} in debt!"
                if debt_cut > 0
                else "Paid a $150 card transfer fee with no debt balance to move."
            ),
            explanation=ExplanationPanel(
                title="0% Balance Transfers",
                concept="Stopping High-Interest Bleed",
                lesson="Moving high-interest credit card debt to a 0% promo card pauses interest so more of your payment reduces the balance.",
                actionable_takeaway="Always pay off a balance-transfer card before the promo period ends, or high interest returns.",
            ),
        )
    if event_type == "bank_auto_loan_financing":
        return BankLoanEvent(
            loan_amount=800.0,
            interest_rate=0.19,
            cash_delta=800.0,
            debt_delta=950.0,
            description="Financed a car purchase to keep $800 in cash, adding $950 in auto loan debt.",
            explanation=ExplanationPanel(
                title="Auto Loans & Depreciation",
                concept="Borrowing for Depreciating Items",
                lesson="Cars lose value every year while your loan charges interest, so a big car note quietly drags down your net worth.",
                actionable_takeaway="Keep car payments small and avoid stretching auto loans to 6 or 7 years.",
            ),
        )
    if event_type == "bank_secured_credit_builder":
        return BankLoanEvent(
            loan_amount=500.0,
            interest_rate=0.0,
            cash_delta=-500.0,
            income_delta=150.0,
            description="Locked $500 into a credit-builder deposit, lowering future borrowing costs by +$150/turn.",
            explanation=ExplanationPanel(
                title="Building Your Credit Score",
                concept="Good Credit Saves Money",
                lesson="A stronger credit score unlocks lower rates on rent deposits, insurance, and loans—saving you money every month.",
                actionable_takeaway="Pay every bill on time and keep credit card balances low to build credit without paying interest.",
            ),
        )

    # =========================================================================
    # RESIDENTIAL DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "residential_monthly_rent":
        rent = 500.0 if player.persona == PersonaTypes.FAMILY else 300.0
        return ResidentialRentEvent(
            rent_amount=rent,
            cash_delta=-rent,
            description=f"Monthly housing payment due: paid ${rent:.0f} to your landlord.",
            explanation=ExplanationPanel(
                title="Monthly Housing Costs",
                concept="Your Biggest Fixed Bill",
                lesson="Rent or a mortgage is usually your largest unavoidable bill every single month.",
                actionable_takeaway="Try to keep housing under 30% of your income so you still have room to save and handle surprises.",
            ),
        )
    if event_type == "residential_roommate_sublet":
        return ResidentialRentEvent(
            rent_amount=0.0,
            cash_delta=450.0,
            description="Rented out your spare room and collected $450 in roommate income!",
            explanation=ExplanationPanel(
                title="Sharing Housing Costs",
                concept="House Hacking",
                lesson="Splitting rent or renting out a spare room shrinks your biggest monthly expense immediately.",
                actionable_takeaway="Lowering your housing cost early in life frees up more cash than cutting out small treats ever will.",
            ),
        )
    if event_type == "residential_rent_hike":
        return ResidentialRentEvent(
            rent_amount=200.0,
            cash_delta=-200.0,
            description="Your landlord raised the rent at renewal, costing an extra $200.",
            explanation=ExplanationPanel(
                title="Rent Increases",
                concept="Rising Living Costs",
                lesson="When a neighborhood gets more popular, landlords raise rent—and renters have to absorb the higher price.",
                actionable_takeaway="Budget for a 3%–5% rent increase each year or be ready to negotiate or move at renewal.",
            ),
        )
    if event_type == "residential_energy_retrofit":
        return ResidentialRentEvent(
            rent_amount=500.0,
            cash_delta=-500.0,
            income_delta=150.0,
            description="Spent $500 on insulation and smart-thermostat upgrades, saving +$150/turn on utilities.",
            explanation=ExplanationPanel(
                title="Energy Efficiency Savings",
                concept="Cutting Fixed Bills",
                lesson="A one-time upgrade that lowers your monthly electricity and heating bills pays you back every single month.",
                actionable_takeaway="Look for small upgrades—like LED bulbs or weather-stripping—that permanently shrink monthly bills.",
            ),
        )
    if event_type == "residential_home_office_setup":
        return ResidentialRentEvent(
            rent_amount=450.0,
            cash_delta=-450.0,
            income_delta=200.0,
            description="Spent $450 setting up a quiet home office, boosting remote earning power by +$200/turn.",
            explanation=ExplanationPanel(
                title="Investing in Your Workspace",
                concept="Earning Capacity",
                lesson="A reliable desk, internet, and workspace can open up better remote jobs and side work.",
                actionable_takeaway="Spend on gear that directly helps you earn more, and skip pricey upgrades that are purely cosmetic.",
            ),
        )
    if event_type == "residential_security_deposit":
        debt_cut = min(player.debt, 900.0)
        return ResidentialRentEvent(
            rent_amount=600.0,
            cash_delta=-600.0,
            debt_delta=-debt_cut,
            description=(
                f"Paid $600 upfront to settle an old lease balance, wiping ${debt_cut:.0f} off your debt!"
                if debt_cut > 0
                else "Put down a $600 security deposit with no old housing debt to clear."
            ),
            explanation=ExplanationPanel(
                title="Clearing Lease Liabilities",
                concept="Upfront Cash vs. Collections",
                lesson="Settling housing balances early prevents landlords from sending inflated fees to debt collectors.",
                actionable_takeaway="Always take move-in and move-out photos so you get your security deposit back in full.",
            ),
        )
    if event_type == "residential_heloc_draw":
        return ResidentialRentEvent(
            rent_amount=0.0,
            cash_delta=1200.0,
            debt_delta=1400.0,
            description="Drew $1,200 from a home equity credit line, adding $1,400 in secured debt.",
            explanation=ExplanationPanel(
                title="Home Equity Credit Lines",
                concept="Borrowing Against Your Home",
                lesson="A HELOC gives you quick cash using your home as collateral, but you still owe the balance plus variable interest.",
                actionable_takeaway="Never borrow against your home for everyday spending—falling behind puts your roof at risk.",
            ),
        )
    if event_type == "residential_downsize_move":
        return ResidentialRentEvent(
            rent_amount=350.0,
            cash_delta=-350.0,
            income_delta=250.0,
            description="Paid $350 in moving costs to downsize to a smaller apartment, freeing +$250/turn!",
            explanation=ExplanationPanel(
                title="Downsizing to Breathe Easier",
                concept="Lowering Fixed Overhead",
                lesson="Moving costs money upfront, but switching to a cheaper place lowers your monthly burden permanently.",
                actionable_takeaway="If rent eats too much of your paycheck, downsizing once can fix your budget for years.",
            ),
        )

    # =========================================================================
    # UNIVERSITY DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "university_upskill":
        is_grad = player.persona == PersonaTypes.FRESH_GRADUATE
        tuition = 400.0 if is_grad else 800.0
        raise_amount = 500.0 if is_grad else 300.0
        return UniversityEvent(
            program_field="Career Upskill Certificate",
            cash_delta=-tuition,
            income_delta=raise_amount,
            description=(
                f"Paid ${tuition:.0f} for a career certificate, permanently boosting your pay by +${raise_amount:.0f}/turn!"
            ),
            explanation=ExplanationPanel(
                title="Paying for Better Skills",
                concept="Return on Education",
                lesson="Spending cash on in-demand skills raises what you earn every paycheck, paying back the cost in just a few turns.",
                actionable_takeaway="Before paying for any course, calculate how many paychecks it will take for the raise to pay you back.",
            ),
        )
    if event_type == "university_merit_grant":
        return UniversityEvent(
            program_field="Academic Research Stipend",
            cash_delta=500.0,
            description="Won a $500 university merit grant for your research work!",
            explanation=ExplanationPanel(
                title="Free Education Money",
                concept="Grants vs. Loans",
                lesson="Grants and scholarships give you cash you never have to pay back—unlike student loans.",
                actionable_takeaway="Always apply for grants, scholarships, and employer tuition help before borrowing a single dollar.",
            ),
        )
    if event_type == "university_student_loan_interest":
        interest_hit = 250.0 if player.debt > 0 else 0.0
        return UniversityEvent(
            program_field="Student Loan Servicing",
            debt_delta=interest_hit,
            description=(
                f"Unpaid student loan interest rolled into your balance, adding ${interest_hit:.0f} in debt."
                if interest_hit > 0
                else "You have no student debt—avoided loan interest!"
            ),
            explanation=ExplanationPanel(
                title="Interest on Top of Interest",
                concept="Interest Capitalization",
                lesson="When you skip paying loan interest, it gets added to your main loan balance—so you start paying interest on your interest.",
                actionable_takeaway="Even small interest payments during school or grace periods keep your loan from snowballing.",
            ),
        )
    if event_type == "university_industry_cert":
        return UniversityEvent(
            program_field="Professional Certification",
            cash_delta=-400.0,
            income_delta=180.0,
            description="Paid $400 for an industry exam and certification, raising your pay by +$180/turn.",
            explanation=ExplanationPanel(
                title="Targeted Certifications",
                concept="High-ROI Credentials",
                lesson="Short, respected industry certifications often boost your salary for a fraction of the cost of a full degree.",
                actionable_takeaway="Check real job postings to see which certifications employers actually pay extra for.",
            ),
        )
    if event_type == "university_bootcamp_loan":
        return UniversityEvent(
            program_field="Technical Bootcamp",
            debt_delta=1200.0,
            income_delta=400.0,
            description="Financed a technical bootcamp with a $1,200 loan, raising your pay by +$400/turn!",
            explanation=ExplanationPanel(
                title="Borrowing to Earn More",
                concept="Good Debt vs. Bad Debt",
                lesson="Taking on debt for training can pay off—but only if the income boost is big enough to crush the loan quickly.",
                actionable_takeaway="Verify real graduate job outcomes before taking out a loan for any training program.",
            ),
        )
    if event_type == "university_paid_research_assist":
        return UniversityEvent(
            program_field="Research Assistantship",
            cash_delta=-150.0,
            income_delta=200.0,
            description="Spent $150 on lab supplies to join a paid research team earning +$200/turn.",
            explanation=ExplanationPanel(
                title="Earn While You Learn",
                concept="Paid Experience",
                lesson="Paid apprenticeships and assistantships let you build resume skills while bringing in steady money.",
                actionable_takeaway="Look for paid internships or assistant roles instead of working for free whenever possible.",
            ),
        )
    if event_type == "university_loan_forbearance":
        return UniversityEvent(
            program_field="Loan Forbearance",
            cash_delta=350.0,
            debt_delta=500.0,
            description="Paused loan payments to keep $350 cash today, but accrued interest added $500 to your debt.",
            explanation=ExplanationPanel(
                title="Pausing Loan Payments",
                concept="Forbearance Trade-Off",
                lesson="Pausing your loan payments frees up cash during a tough month, but interest keeps growing in the background.",
                actionable_takeaway="Use payment pauses only for short emergencies, and resume paying as soon as your cash recovers.",
            ),
        )
    if event_type == "university_alumni_workshop":
        return UniversityEvent(
            program_field="Career Networking Summit",
            cash_delta=-250.0,
            income_delta=120.0,
            description="Paid $250 for an alumni career workshop, landing referrals worth +$120/turn.",
            explanation=ExplanationPanel(
                title="Investing in Your Network",
                concept="Career Referrals",
                lesson="Many of the best-paying jobs and freelance clients come from people who already know and trust your work.",
                actionable_takeaway="Stay in touch with peers and mentors—a strong network is one of your best career safety nets.",
            ),
        )

    # =========================================================================
    # CITY CENTER DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "city_tax_audit":
        return CityCenterEvent(
            category="Taxation",
            cash_delta=-500.0,
            description="A tax audit rejected an undocumented write-off, costing you a $500 fine.",
            explanation=ExplanationPanel(
                title="Tax Audits & Receipts",
                concept="Keep Your Paperwork",
                lesson="If you claim a tax write-off without receipts to prove it, the tax office can charge back taxes and penalties.",
                actionable_takeaway="Save digital copies of work receipts and keep business spending separate from personal spending.",
            ),
        )
    if event_type == "city_tax_refund":
        is_family = player.persona == PersonaTypes.FAMILY
        refund = 1200.0 if is_family else 600.0
        return CityCenterEvent(
            category="Tax Credit",
            cash_delta=refund,
            description=(
                f"Child Tax Credit boosted your annual tax refund to ${refund:.0f}!"
                if is_family
                else f"Filed your annual taxes and received a ${refund:.0f} refund!"
            ),
            explanation=ExplanationPanel(
                title="Tax Refunds & Credits",
                concept="Tax Credits",
                lesson="A tax credit cuts your tax bill dollar for dollar, putting real cash back into your pocket.",
                actionable_takeaway="Check every year for credits you qualify for—like family, education, or retirement saver credits.",
            ),
        )
    if event_type == "city_small_business_grant":
        return CityCenterEvent(
            category="Municipal Grant",
            cash_delta=1000.0,
            description="Awarded a $1,000 local small-business stimulus grant!",
            explanation=ExplanationPanel(
                title="City Grants",
                concept="Free Public Funding",
                lesson="Local governments often hand out grants to support small businesses and job training with zero repayment required.",
                actionable_takeaway="Check your city's website for local micro-grants and training vouchers before taking out loans.",
            ),
        )
    if event_type == "city_cpa_tax_filing":
        debt_cut = min(player.debt, 900.0)
        return CityCenterEvent(
            category="Tax Advisory",
            cash_delta=-300.0,
            debt_delta=-debt_cut,
            description=(
                f"Paid a CPA $300 to fix past filings, cutting ${debt_cut:.0f} off your debt!"
                if debt_cut > 0
                else "Paid $300 for a CPA review, confirming your books are already debt-free."
            ),
            explanation=ExplanationPanel(
                title="Hiring a Tax Pro",
                concept="Paying for Expertise",
                lesson="When your taxes get complicated, a good accountant can legally save you far more than their fee.",
                actionable_takeaway="DIY simple taxes, but consider a pro if you freelance, own property, or owe back taxes.",
            ),
        )
    if event_type == "city_business_license":
        return CityCenterEvent(
            category="Permits & Licensing",
            cash_delta=-350.0,
            income_delta=200.0,
            description="Paid $350 for a city business permit, unlocking +$200/turn in legitimate side income.",
            explanation=ExplanationPanel(
                title="Going Official",
                concept="Business Licensing",
                lesson="Getting properly licensed costs money upfront, but lets you take on bigger, higher-paying clients safely.",
                actionable_takeaway="Factor permits, insurance, and taxes into your prices when starting any side business.",
            ),
        )
    if event_type == "city_transit_annual_pass":
        return CityCenterEvent(
            category="Public Transit",
            cash_delta=-400.0,
            income_delta=140.0,
            description="Bought a $400 annual transit pass, saving +$140/turn on gas and parking.",
            explanation=ExplanationPanel(
                title="Commute Economics",
                concept="Annual Pass vs. Driving",
                lesson="Paying upfront for a yearly transit pass often costs way less than gas, parking, and car wear every month.",
                actionable_takeaway="Add up your true monthly driving costs—switching commutes can feel like an instant raise.",
            ),
        )
    if event_type == "city_irs_payment_plan":
        return CityCenterEvent(
            category="Tax Payment Plan",
            cash_delta=500.0,
            debt_delta=620.0,
            description="Set up a tax installment plan to keep $500 cash today, adding $620 in tax debt and fees.",
            explanation=ExplanationPanel(
                title="Tax Payment Plans",
                concept="Spreading Out a Tax Bill",
                lesson="If you can't pay a tax bill all at once, a payment plan avoids harsh penalties—but still charges interest.",
                actionable_takeaway="Always file your taxes on time even if you can't pay in full; late-filing penalties are much worse.",
            ),
        )
    if event_type == "city_civic_bond_purchase":
        return CityCenterEvent(
            category="Municipal Bonds",
            cash_delta=-600.0,
            income_delta=180.0,
            description="Bought $600 in local city bonds, earning +$180/turn in steady interest.",
            explanation=ExplanationPanel(
                title="Lending to Your City",
                concept="Municipal Bonds",
                lesson="Buying a bond means you lend money to a city or government in exchange for steady, predictable interest payments.",
                actionable_takeaway="Bonds grow slower than stocks, but they help steady your finances when markets get bumpy.",
            ),
        )

    # =========================================================================
    # OFFICE DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "office_furlough":
        return OfficeEvent(
            role_impact="Unpaid Leave",
            cash_delta=-600.0,
            description="Company cutbacks forced a short unpaid furlough, costing you $600.",
            explanation=ExplanationPanel(
                title="Sudden Paycheck Cuts",
                concept="Emergency Fund",
                lesson="Even steady full-time jobs can face sudden cutbacks, unpaid leave, or layoffs with little warning.",
                actionable_takeaway="Aim to keep 3 to 6 months of basic bills in cash so a job hiccup doesn't derail your life.",
            ),
        )
    if event_type in ("office_performance_bonus", "office_performance_bonux"):
        payout = 1600.0 if player.persona == PersonaTypes.FREELANCER else 800.0
        return OfficeEvent(
            role_impact="Merit Bonus",
            cash_delta=payout,
            description=f"Great work this quarter earned you a ${payout:.0f} bonus!",
            explanation=ExplanationPanel(
                title="Handling a Bonus",
                concept="One-Time Windfalls",
                lesson="Bonuses aren't guaranteed every month, so upgrading your lifestyle because of one can trap you later.",
                actionable_takeaway="Put at least half of any bonus toward debt or savings, and enjoy a smaller slice guilt-free.",
            ),
        )
    if event_type == "office_promotion":
        return OfficeEvent(
            role_impact="Senior Promotion",
            income_delta=400.0,
            description="Promoted to a senior role! Your paycheck permanently rose by +$400/turn.",
            explanation=ExplanationPanel(
                title="Why Raises Beat Bonuses",
                concept="Permanent Pay Growth",
                lesson="A base salary raise pays you extra every single payday from now on—worth far more than a one-time bonus.",
                actionable_takeaway="When you get a raise, automatically send part of the new money to savings before you get used to spending it.",
            ),
        )
    if event_type == "office_401k_contribution":
        return OfficeEvent(
            role_impact="Retirement Match",
            cash_delta=-400.0,
            income_delta=200.0,
            description="Contributed $400 to your workplace retirement plan, unlocking +$200/turn in employer match!",
            explanation=ExplanationPanel(
                title="Employer Retirement Match",
                concept="Free Money at Work",
                lesson="When your employer matches your retirement savings, skipping it is like turning down part of your paycheck.",
                actionable_takeaway="Always contribute at least enough to get the full employer match—it's an instant guaranteed return.",
            ),
        )
    if event_type == "office_commuter_car_lease":
        return OfficeEvent(
            role_impact="Commuter Lease",
            cash_delta=600.0,
            debt_delta=780.0,
            description="Leased a commuter car to keep $600 cash upfront, adding $780 in lease obligations.",
            explanation=ExplanationPanel(
                title="Leasing vs. Buying",
                concept="Endless Car Payments",
                lesson="Leasing keeps upfront cash low, but at the end of the lease you own nothing and have to pay all over again.",
                actionable_takeaway="Buying a reliable used car and keeping it after it's paid off beats back-to-back leases.",
            ),
        )
    if event_type == "office_executive_coaching":
        return OfficeEvent(
            role_impact="Career Coaching",
            cash_delta=-500.0,
            income_delta=250.0,
            description="Invested $500 in negotiation and leadership coaching, boosting pay by +$250/turn.",
            explanation=ExplanationPanel(
                title="Negotiating Your Worth",
                concept="Career ROI",
                lesson="Learning how to negotiate salary and present your impact can add thousands to your earnings every year.",
                actionable_takeaway="Track your wins at work and research market pay before every performance review.",
            ),
        )
    if event_type == "office_overtime_burnout":
        return OfficeEvent(
            role_impact="Heavy Overtime",
            cash_delta=650.0,
            debt_delta=300.0,
            description="Worked heavy overtime for +$650 cash, but stress and burnout racked up $300 in recovery bills.",
            explanation=ExplanationPanel(
                title="The Hidden Cost of Burnout",
                concept="Sustainable Pace",
                lesson="Pushing nonstop overtime brings quick cash, but exhaustion can lead to health bills and mistakes.",
                actionable_takeaway="Use overtime for short-term goals—not as a permanent way to cover everyday bills.",
            ),
        )
    if event_type == "office_relocation_package":
        return OfficeEvent(
            role_impact="Job Relocation",
            cash_delta=-700.0,
            income_delta=350.0,
            description="Paid $700 in moving costs for a better role across town, boosting income by +$350/turn!",
            explanation=ExplanationPanel(
                title="Moving for Higher Pay",
                concept="Upfront Cost vs. Higher Salary",
                lesson="Relocating takes cash upfront, so you need enough savings to cover the move before the bigger paychecks arrive.",
                actionable_takeaway="Always ask a new employer for a relocation stipend before paying moving costs out of pocket.",
            ),
        )

    # =========================================================================
    # SLUMS DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "slums_payday_loan":
        if player.persona == PersonaTypes.DEBT_SURVIVOR:
            return SlumsEvent(
                risk_level="High (Avoided)",
                cash_delta=0.0,
                debt_delta=0.0,
                description="Street Smart instincts kicked in—you spotted the 400% APR payday loan trap and walked away!",
                explanation=ExplanationPanel(
                    title="Dodging Predatory Loans",
                    concept="Payday Loan Traps",
                    lesson="Payday lenders charge extreme interest rates that turn a tiny cash loan into a debt spiral.",
                    actionable_takeaway="Stay away from payday lenders—check local credit unions or payment plans instead.",
                ),
            )
        return SlumsEvent(
            risk_level="Extreme",
            cash_delta=300.0,
            debt_delta=600.0,
            description="Took a predatory payday loan: got $300 cash today, but now owe $600 in debt!",
            explanation=ExplanationPanel(
                title="The Payday Loan Trap",
                concept="Predatory Interest",
                lesson="Borrowing $300 and immediately owing $600 destroys your net worth and snowballs fast if unpaid.",
                actionable_takeaway="Pay off your highest-interest debt first so it stops draining your future paychecks.",
            ),
        )
    if event_type == "slums_street_loss":
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=-200.0,
            description="Lost $200 in unprotected cash in a high-risk area.",
            explanation=ExplanationPanel(
                title="Carrying Too Much Cash",
                concept="Protecting Your Money",
                lesson="If physical cash is lost or stolen, it is gone forever—there is no bank to replace it.",
                actionable_takeaway="Carry only what you need for the day and keep the rest in an insured bank account.",
            ),
        )
    if event_type == "slums_salvage_flip":
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=500.0,
            description="Spotted undervalued goods at a street auction and flipped them for +$500 profit!",
            explanation=ExplanationPanel(
                title="Buying Low, Selling High",
                concept="Spotting Real Value",
                lesson="You make money when you buy something for less than it's truly worth, not just when you sell it.",
                actionable_takeaway="Know the real market price before buying second-hand items to resell.",
            ),
        )
    if event_type == "slums_uninsured_theft":
        return SlumsEvent(
            risk_level="High",
            cash_delta=-450.0,
            description="Uninsured gear was stolen from your bag, costing $450 to replace.",
            explanation=ExplanationPanel(
                title="Why Insurance Exists",
                concept="Protecting Against Big Losses",
                lesson="Renters and property insurance cost very little each month compared to replacing stolen essentials out of pocket.",
                actionable_takeaway="Insure the things you couldn't easily afford to replace tomorrow.",
            ),
        )
    if event_type == "slums_pawn_shop_collateral":
        if player.persona == PersonaTypes.DEBT_SURVIVOR:
            return SlumsEvent(
                risk_level="Medium (Avoided)",
                cash_delta=0.0,
                debt_delta=0.0,
                description="Street Smart instincts warned you off a steep pawn ticket—no bad debt added!",
                explanation=ExplanationPanel(
                    title="Skipping Expensive Pawn Loans",
                    concept="High-Fee Collateral Loans",
                    lesson="Pawn shops lend far less than an item is worth and charge heavy fees to get your property back.",
                    actionable_takeaway="If you truly need cash, selling an unused item outright usually beats paying pawn fees.",
                ),
            )
        return SlumsEvent(
            risk_level="High",
            cash_delta=400.0,
            debt_delta=560.0,
            description="Pawned valuables for $400 quick cash, adding $560 owed to buy them back.",
            explanation=ExplanationPanel(
                title="Pawn Shop Loans",
                concept="Cost of Quick Cash",
                lesson="Short-term pawn loans give instant cash, but steep fees mean you pay way more to reclaim your own belongings.",
                actionable_takeaway="Build even a $500 starter emergency fund so you never have to pawn your own gear.",
            ),
        )
    if event_type == "slums_debt_collector_settlement":
        debt_cut = min(player.debt, 1800.0)
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=-600.0,
            debt_delta=-debt_cut,
            description=(
                f"Negotiated a $600 lump-sum payoff with a collector, wiping ${debt_cut:.0f} off your debt!"
                if debt_cut > 0
                else "Paid $600 for a debt checkup, though you had no delinquent debt to settle."
            ),
            explanation=ExplanationPanel(
                title="Settling Old Debt for Less",
                concept="Debt Negotiation",
                lesson="Collectors often buy old debt for pennies and will accept a smaller lump-sum cash payment to close the account.",
                actionable_takeaway="Always get any debt settlement agreement in writing before sending a single dollar.",
            ),
        )
    if event_type == "slums_cash_gig_under_table":
        return SlumsEvent(
            risk_level="Medium",
            cash_delta=500.0,
            debt_delta=350.0,
            description="Took an off-the-books cash gig for +$500, but unreported taxes added $350 in tax debt.",
            explanation=ExplanationPanel(
                title="Unreported Cash Income",
                concept="Taxes Still Apply",
                lesson="Cash jobs don't withhold taxes for you—skipping taxes now can come back later as penalties and back taxes.",
                actionable_takeaway="Whenever you earn untaxed cash, immediately set aside 25%–30% for taxes.",
            ),
        )
    if event_type == "slums_title_loan_advance":
        if player.persona == PersonaTypes.DEBT_SURVIVOR:
            return SlumsEvent(
                risk_level="Extreme (Avoided)",
                cash_delta=0.0,
                debt_delta=0.0,
                description="Street Smart instincts saved you from a predatory car title loan!",
                explanation=ExplanationPanel(
                    title="Avoiding Title Loans",
                    concept="Asset-Seizure Risk",
                    lesson="Car title loans charge massive interest and let the lender take your car if you miss a payment.",
                    actionable_takeaway="Never put the car you need for work on the line for a short-term high-interest loan.",
                ),
            )
        return SlumsEvent(
            risk_level="Extreme",
            cash_delta=700.0,
            debt_delta=1100.0,
            description="Signed a car title loan for $700 cash, tacking on $1,100 in high-interest debt!",
            explanation=ExplanationPanel(
                title="Car Title Loans",
                concept="High-Risk Secured Debt",
                lesson="Title loans hand you quick cash but attach huge fees and risk losing the vehicle you rely on to earn money.",
                actionable_takeaway="Talk to your existing lenders about hardship options before touching a title loan.",
            ),
        )

    # =========================================================================
    # HOSPITAL DISTRICT TILE EVENTS (8)
    # =========================================================================
    if event_type == "hospital_er_visit":
        return HospitalEvent(
            procedure="Emergency Room Care",
            cash_delta=-1200.0,
            description="An unexpected emergency room visit left you with a $1,200 medical bill.",
            explanation=ExplanationPanel(
                title="Surprise Medical Bills",
                concept="Health Emergency Risk",
                lesson="A single unexpected hospital trip is one of the fastest ways to wipe out savings or trigger bankruptcy.",
                actionable_takeaway="Know your insurance deductible and keep emergency cash ready for unexpected health bills.",
            ),
        )
    if event_type == "hospital_prescription":
        return HospitalEvent(
            procedure="Specialty Prescription",
            cash_delta=-300.0,
            description="A specialty prescription refill cost $300 out of pocket.",
            explanation=ExplanationPanel(
                title="Prescription Drug Costs",
                concept="Generic vs. Brand-Name",
                lesson="Brand-name medications can cost several times more than identical generic versions.",
                actionable_takeaway="Always ask your doctor or pharmacist if a cheaper generic version is available.",
            ),
        )
    if event_type == "hospital_wellness_rebate":
        return HospitalEvent(
            procedure="Preventive Checkup",
            cash_delta=200.0,
            description="Finished your annual checkup and earned a $200 insurance wellness rebate!",
            explanation=ExplanationPanel(
                title="Wellness Rewards",
                concept="Preventive Care Pays",
                lesson="Insurers gladly pay you small rebates for routine checkups because catching problems early avoids huge bills.",
                actionable_takeaway="Claim your free annual physical and any wellness perks offered by your health plan.",
            ),
        )
    if event_type == "hospital_medical_payment_plan":
        return HospitalEvent(
            procedure="Hospital Payment Plan",
            cash_delta=500.0,
            debt_delta=600.0,
            description="Split a hospital bill into installments—keeping $500 cash today while adding $600 in medical debt.",
            explanation=ExplanationPanel(
                title="Hospital Payment Plans",
                concept="Protecting Your Cash Flow",
                lesson="Asking the hospital for a payment plan protects your bank balance so you don't drain your rent money all at once.",
                actionable_takeaway="Never put medical bills on a high-interest credit card before asking the hospital for a low-interest plan.",
            ),
        )
    if event_type == "hospital_preventive_checkup":
        return HospitalEvent(
            procedure="Preventive Screening",
            cash_delta=-180.0,
            income_delta=90.0,
            description="Paid $180 for a preventive health screening, preventing bigger costs and saving +$90/turn.",
            explanation=ExplanationPanel(
                title="Prevention Beats Emergencies",
                concept="Small Spend, Big Protection",
                lesson="Spending a little on routine care now helps you avoid missed workdays and expensive emergency treatments later.",
                actionable_takeaway="Budget for routine dental and medical visits just like regular car maintenance.",
            ),
        )
    if event_type == "hospital_bill_negotiation":
        debt_cut = min(player.debt, 1000.0)
        return HospitalEvent(
            procedure="Medical Bill Audit",
            cash_delta=-250.0,
            debt_delta=-debt_cut,
            description=(
                f"Paid $250 for an itemized bill audit, slashing ${debt_cut:.0f} off your debt!"
                if debt_cut > 0
                else "Paid $250 for a bill audit, though you had no debt left to reduce."
            ),
            explanation=ExplanationPanel(
                title="Checking Your Hospital Bill",
                concept="Itemized Bill Errors",
                lesson="Medical bills frequently contain duplicate charges or coding errors—asking for an itemized bill often lowers the total.",
                actionable_takeaway="Always request an itemized hospital bill and ask about charity care or cash-pay discounts.",
            ),
        )
    if event_type == "hospital_hsa_contribution":
        return HospitalEvent(
            procedure="HSA Savings Account",
            cash_delta=-350.0,
            income_delta=130.0,
            description="Put $350 into a tax-free Health Savings Account, giving you +$130/turn in tax and care savings.",
            explanation=ExplanationPanel(
                title="Health Savings Accounts (HSA)",
                concept="Tax-Free Health Cushion",
                lesson="An HSA lets you save money for medical costs without paying income tax on it, and unused funds roll over every year.",
                actionable_takeaway="If your health plan qualifies for an HSA, treat it as a powerful tax-free backup fund.",
            ),
        )
    if event_type == "hospital_dental_financing":
        return HospitalEvent(
            procedure="Dental Financing",
            cash_delta=400.0,
            debt_delta=520.0,
            description="Financed dental work to keep $400 cash on hand, adding $520 in medical credit debt.",
            explanation=ExplanationPanel(
                title="Medical Credit Cards",
                concept="Deferred Interest Traps",
                lesson="Medical financing cards often charge retroactive interest on the entire bill if you miss the payoff deadline by even one day.",
                actionable_takeaway="Read the fine print on healthcare credit cards and set an auto-pay to finish before the promo ends.",
            ),
        )

    # =========================================================================
    # INVESTMENT DISTRICT TILE EVENTS (7)
    # =========================================================================
    if event_type == "investment_market_dip":
        return InvestmentEvent(
            asset_class="Broad Equity Index",
            cash_delta=-600.0,
            description="A sudden market drop shaved $600 off your investment balance.",
            explanation=ExplanationPanel(
                title="Market Dips Happen",
                concept="Short-Term Volatility",
                lesson="Stock prices regularly drop 10%–20% in the short run—selling in a panic turns a temporary dip into a permanent loss.",
                actionable_takeaway="Never invest money you'll need in the next 1–3 years into stocks.",
            ),
        )
    if event_type == "investment_dividend":
        return InvestmentEvent(
            asset_class="Dividend ETF",
            cash_delta=350.0,
            description="Quarterly dividends paid out +$350 in passive cash!",
            explanation=ExplanationPanel(
                title="Dividend Payouts",
                concept="Cash-Flowing Investments",
                lesson="Many established companies share a slice of their profits with shareholders as regular cash payouts.",
                actionable_takeaway="Reinvest your dividends automatically when you're young so your investments buy even more shares.",
            ),
        )
    if event_type == "investment_bull_rally":
        return InvestmentEvent(
            asset_class="S&P 500 Index Fund",
            cash_delta=1000.0,
            description="A strong market rally grew your index fund position by +$1,000!",
            explanation=ExplanationPanel(
                title="Long-Term Market Growth",
                concept="Time in the Market",
                lesson="Owning a broad mix of companies lets your wealth grow alongside the economy over time.",
                actionable_takeaway="Invest a steady amount every month instead of trying to guess the perfect day to buy.",
            ),
        )
    if event_type == "investment_ipo_windfall":
        return InvestmentEvent(
            asset_class="Growth Equity",
            cash_delta=750.0,
            description="An early stock holding surged after going public, netting +$750 cash!",
            explanation=ExplanationPanel(
                title="Locking In Big Gains",
                concept="Taking Profits & Diversifying",
                lesson="Single stocks can jump fast, but they can also crash just as quickly—locking in gains protects your win.",
                actionable_takeaway="Move big wins from single risky stocks into diversified index funds or pay off debt.",
            ),
        )
    if event_type == "investment_index_etf_buy":
        return InvestmentEvent(
            asset_class="Total Market ETF",
            cash_delta=-800.0,
            income_delta=260.0,
            description="Invested $800 into a low-cost index ETF, generating +$260/turn in growing passive returns!",
            explanation=ExplanationPanel(
                title="Low-Cost Index Funds",
                concept="Diversified Investing",
                lesson="Instead of betting on one company, an index ETF spreads your cash across hundreds of companies for a tiny fee.",
                actionable_takeaway="Keep investing simple: broad, low-fee index funds beat most high-fee stock pickers over time.",
            ),
        )
    if event_type == "investment_margin_leverage":
        return InvestmentEvent(
            asset_class="Margin Brokerage Account",
            cash_delta=1000.0,
            debt_delta=1250.0,
            description="Borrowed $1,000 on margin to boost buying power, adding $1,250 in brokerage debt.",
            explanation=ExplanationPanel(
                title="Investing on Margin",
                concept="Borrowed Investing Risk",
                lesson="Margin lets you invest with borrowed money, which magnifies wins—but also magnifies losses and charges interest.",
                actionable_takeaway="Stick to investing money you actually own; margin calls can wipe out your account during a dip.",
            ),
        )
    if event_type == "investment_rental_reit_stake":
        return InvestmentEvent(
            asset_class="Real Estate Trust (REIT)",
            cash_delta=-1000.0,
            income_delta=320.0,
            description="Invested $1,000 into a real estate trust (REIT), earning +$320/turn in rental distributions!",
            explanation=ExplanationPanel(
                title="Real Estate Without Being a Landlord",
                concept="REIT Income",
                lesson="A REIT lets you invest in apartments or commercial buildings and collect rental payouts without fixing toilets yourself.",
                actionable_takeaway="Use REITs if you want real-estate income without tying up a massive down payment in one house.",
            ),
        )

    return None