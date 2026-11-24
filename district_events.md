# Finance Simulator — District Events & Real-Life Financial Concepts

This document is a dedicated personal finance learning log for every district event in the **Finance Simulator**. Unlike `logs.md` (software engineering, Linux, FastAPI, DevOps) and `game_core.md` (game engine architecture), this file focuses strictly on the **real-world banking, economic, and personal finance meaning** behind each in-game event.

---

## 1. University District (Education & Human Capital)

### 1. University Upskill (`university_upskill`) — Investing in Human Capital
* **The trade-off:** You spend cash upfront (tuition for a certification, bootcamp, or degree) to permanently increase how much you earn every paycheck. In finance, this is called **investing in human capital**—your skills are an asset that pays dividends (higher salary) over time.
* **Why the Fresh Graduate gets a better deal:**
  * **Lower cost (\$400 vs. \$800):** Early-career grads often qualify for student/recent-alumni discounts, subsidized training programs, or have lower opportunity costs than established professionals paying full price for executive education.
  * **Bigger salary jump (+\$500 vs. +\$300):** When you're starting near entry-level pay, adding a high-demand skill (like cloud engineering, accounting certs, or software skills) causes a dramatic leap in salary. For someone already mid-career, an extra certificate usually gives a smaller incremental raise.

### 2. Merit Academic Grant (`university_merit_grant`) — Free Money vs. Borrowed Money
* **The meaning:** A **grant** (or merit scholarship/research stipend) is money awarded for strong performance or qualifying criteria.
* **Why it matters financially:** Unlike a student loan, a grant **never has to be paid back** and carries no interest. It's a pure boost to your cash and net worth with zero strings attached—one of the highest-leverage ways to fund education without taking on debt.

### 3. Student Loan Interest (`university_student_loan_interest`) — Interest Capitalization
* **The meaning:** Even when no cash leaves your bank account today, unpaid student loans quietly accrue interest in the background. When that unpaid interest gets tacked onto your main loan balance, it's called **interest capitalization**—your total debt grows (+\$250), and from that point on, you start paying *interest on your interest*.
* **Why debt-free players aren't affected (\$0):** If you don't carry debt, interest rates can't hurt you. It shows the real-world difference between carrying liabilities (which compound *against* you) and being debt-free (which shields you from compounding costs).

---

## 2. Market District (Cost of Living & Commerce)
*Events wired in engine (ask to explain any of these to expand their real-life breakdowns here):*
- `market_grocery_inflation`
- `market_side_hustle`
- `market_appliance_repair`
- `market_bulk_discount`

---

## 3. Bank District (Credit & Liquidity)
*Events wired in engine (ask to explain any of these to expand their real-life breakdowns here):*
- `bank_personal_loan`
- `bank_savings_interest`
- `bank_overdraft_fee`

---

## 4. Residential District (Shelter & Real Estate)
*Events wired in engine (ask to explain any of these to expand their real-life breakdowns here):*
- `residential_monthly_rent`
- `residential_roommate_sublet`
- `residential_rent_hike`

---

## 5. City Center District (Governance & Civic Duty)

### 1. Tax Audit (`city_tax_audit`, -\$500) — Tax Audits & Disallowed Deductions
* **The meaning:** A tax authority (like the IRS or BIR) reviews your past tax filings to verify that your reported income and claimed deductions are backed by real documentation. If you miscalculated, underreported side income, or claimed deductions without receipts, they disallow them and hit you with **back taxes, penalties, and interest**.
* **Why it matters financially:** Poor record-keeping or aggressive tax filing creates a hidden liability that can surface months or years later as a sudden lump-sum cash hit. Keeping clean receipts and setting aside taxes on non-salaried income prevents audit shocks.

### 2. Tax Refund (`city_tax_refund`, +\$600 / +\$1,200 for Family) — Tax Overwithholding & Tax Credits
* **The meaning:** Throughout the year, employers withhold estimated taxes from your paycheck. When you file your annual return, if more was withheld than you actually owed—or if you qualify for **tax credits**—the government sends back the difference as a lump-sum refund.
* **Why the Family persona gets double (+\$1,200):** Governments offer targeted **tax credits** like the **Child Tax Credit** to offset the high cost of raising dependents. Unlike a *tax deduction* (which only reduces your taxable income), a *tax credit* reduces your actual tax bill dollar-for-dollar—making it far more valuable.

### 3. Small Business Grant (`city_small_business_grant`, +\$1,000) — Municipal Subsidies & Non-Dilutive Capital
* **The meaning:** Local and national governments periodically distribute **grants** to encourage entrepreneurship, local commerce, or economic recovery.
* **Why it matters financially:** Just like an academic grant, a business grant is **non-dilutive capital**—you don't repay it like a bank loan, and you don't give up ownership equity like you would to an investor. It injects pure liquidity straight into your cash balance.

---

## 6. Office District (Labor & Career)

### 1. Corporate Furlough (`office_furlough`, -\$600) — Unpaid Leave & Income Interruption Risk
* **The meaning:** A **furlough** is a mandatory, temporary unpaid leave of absence imposed by an employer during a downturn or budget freeze. You aren't permanently fired (you keep your job title and often benefits), but your paychecks pause or shrink.
* **Why it matters financially:** Even "stable" W-2 jobs carry **income interruption risk**. Fixed bills like rent, groceries, and loan payments do not pause when your employer cuts hours—which is why an emergency fund of 3–6 months of living expenses is critical.

### 2. Performance Bonus (`office_performance_bonus`, +\$800 / 2× for Freelancer) — Variable Compensation & Uncapped Upside
* **The meaning:** A one-time cash payout tied to strong quarterly results, hitting targets, or delivering a major project—separate from your guaranteed base salary.
* **Why the Freelancer gets 2× (+\$1,600):** Salaried employees usually have capped bonuses tied to company budgets, whereas freelancers and independent contractors have **uncapped upside**—landing a high-value rush contract or retainer directly scales their payout without a corporate ceiling.
* **Financial takeaway:** Because bonuses are irregular and unpredictable, you should never build your monthly rent or loan payments around expecting one; treat windfalls as fuel for debt payoff or investments.

### 3. Career Promotion (`office_promotion`, +\$400/turn permanent) — Structural Base-Pay Growth
* **The meaning:** Moving up a career tier permanently raises your recurring base salary rather than giving you a one-time check.
* **Why it matters financially:** A permanent raise compounds across every future paycheck, increases employer retirement matches, and expands your monthly savings rate—as long as you avoid **lifestyle creep** (spending the entire raise on a pricier apartment or car).

---

## 7. Slums District (High Risk & Distress)

### 1. Predatory Payday Loan (`slums_payday_loan`, +\$300 cash, +\$600 debt) — Predatory Lending & Debt Traps
* **The meaning:** A **payday loan** (or informal "5-6" loan shark) gives you fast cash today with no credit check, but charges astronomical fees and effective annual interest rates (often **300%–500% APR**). Borrowing \$300 can quickly require repaying \$600 once fees and rollovers pile up.
* **Why the Debt Survivor is immune (\$0 cash, \$0 debt):** People who have already survived severe debt learn to recognize predatory terms, hidden rollover fees, and desperation traps—they walk away rather than trading a short-term cash crunch for a crushing long-term liability.

### 2. Street Loss / Robbery (`slums_street_loss`, -\$200) — Uninsured Cash Risk
* **The meaning:** Carrying physical cash—or storing wealth outside insured financial institutions—exposes you to permanent, unrecoverable loss from theft, scams, or accidents.
* **Why it matters financially:** Money in an insured bank account (FDIC/PDIC) or paid via credit card comes with fraud protection and dispute rights. Physical cash has **zero recovery protection** once it's gone.

### 3. Informal Salvage Flip (`slums_salvage_flip`, +\$500) — Arbitrage & Informal Flipping
* **The meaning:** Buying undervalued, secondhand, or distressed goods (electronics, furniture, liquidation pallets) and reselling them at market value for a quick cash profit.
* **Why it matters financially:** In economics, this is **arbitrage**—profiting from a price gap between two markets using sweat equity and sharp pricing knowledge, without needing formal credentials or large starting capital.

---

## 8. Hospital District (Healthcare & Emergency Reserves)

### 1. Emergency Room Visit (`hospital_er_visit`, -\$1,200) — Catastrophic Medical Shock & Deductibles
* **The meaning:** Unplanned ER visits, ambulance rides, or out-of-network emergency care are among the single largest causes of sudden personal bankruptcy. Even *with* health insurance, you must pay your **deductible** and **co-insurance** out of pocket before coverage kicks in.
* **Why it matters financially:** Medical emergencies don't wait for payday. Without dedicated emergency cash reserves or an HSA/health plan, a single hospital bill often forces people onto high-interest credit cards or medical collections.

### 2. Prescription Drug Spike (`hospital_prescription`, -\$300) — Recurring Out-of-Pocket Healthcare Costs
* **The meaning:** Brand-name medications, specialist refills, or uncovered prescriptions create sudden out-of-pocket medical expenses that aren't always fully subsidized by basic insurance.
* **Why it matters financially:** Healthcare costs are **inelastic**—you can't simply skip needed medication the way you can skip dining out. Budgeting for recurring health costs and asking for generic equivalents protects your monthly cash flow.

### 3. Preventive Wellness Rebate (`hospital_wellness_rebate`, +\$200) — Preventive Care Incentives
* **The meaning:** Many health insurers and employers offer cash rebates, gift cards, or lower premiums when you complete annual checkups, screenings, or wellness milestones.
* **Why it matters financially:** Insurers know **preventive care is far cheaper than emergency care**—catching an issue early saves thousands in future hospital bills, so they share a slice of those savings back with you.

---

## 9. Investment District (Capital Markets & Compounding)

### 1. Market Dip / Correction (`investment_market_dip`, -\$600) — Market Volatility & Drawdowns
* **The meaning:** Stock and index markets never rise in a straight line. A **market correction** (a 10%+ drop) or short-term bear dip reduces the value of your invested portfolio due to recessions, interest rate hikes, or investor panic.
* **Why it matters financially:** Investing always carries **short-term volatility risk**. If you invest money you need next month (like rent money) and are forced to sell during a dip, a temporary *paper loss* becomes a permanent *realized loss*.

### 2. Dividend Payout (`investment_dividend`, +\$350) — Passive Cash Flow & Dividend Yields
* **The meaning:** Mature, profitable companies (and dividend ETFs) distribute a portion of their earnings directly to shareholders as regular cash payments called **dividends**—without you having to sell a single share.
* **Why it matters financially:** Dividends represent true **passive income**: your money generates cash flow even while you sleep. Reinvesting dividends buys more shares, which pay even larger future dividends (**compounding**).

### 3. Bull Market Rally (`investment_bull_rally`, +\$1,000) — Capital Appreciation & Compounding Growth
* **The meaning:** During a **bull market**, strong corporate earnings and economic growth drive asset prices steadily higher, increasing the market value of your stocks or index funds (**capital appreciation**).
* **Why it matters financially:** Unlike a savings account that barely keeps pace with inflation, owning productive assets (equities/index funds) over the long term is the primary engine for building real wealth and outpacing inflation.
