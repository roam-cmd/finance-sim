# Finance Simulator — Game Architecture & Technical Design Log

This document serves as the living architectural log and technical design record for the **Finance Simulator** game engine. It tracks all game mechanics, domain boundaries, schema architectures, state machine lifecycles, and Architectural Decision Records (ADRs) implemented in accordance with `projects.md`.

---

## 1. Executive Summary & System Philosophy

- **Goal:** Teach real-world banking, debt mechanics, investing, and personal finance through an interactive session-based turn-based strategy board game.
- **Server-Authoritative Game Engine:** The FastAPI application acts as the authoritative source of truth. Clients (browsers/mobile apps) are dumb renderers that display state and dispatch user intent. All dice rolls, movement validations, tile interactions, economic calculations, and win-condition evaluations are computed server-side in Python.
- **Pure State Transitions:** Game progression follows pure, deterministic state transitions:
  $$\text{State}_{t+1} = f(\text{State}_t, \text{Action})$$
  Every state transition is persisted in PostgreSQL to ensure crash-recovery, auditability, and replay capability.

---

## 2. The Core Architecture: Outer Loop vs. Inner Loop

A fundamental design boundary separates persistent user meta-progression from session-based gameplay mechanics:

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                      OUTER LOOP (Persistent Meta-Game)                    │
│                                                                           │
│   • Managed by: AccountTable & WalletTable (PostgreSQL)                   │
│   • Tracks: User accounts, long-term token balance, unlockable cosmetics, │
│     persona unlocks (e.g., unlocking "Family"), and match entry tickets.   │
│   • Lifetime: Permanent across all sessions.                              │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                         Player joins │ a Match (POST /games)
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      INNER LOOP (Ephemeral Match Engine)                  │
│                                                                           │
│   • Managed by: GameSession, Player, Tile, TileEvent                      │
│   • Tracks: 9×9 board positions, in-game ephemeral cash ($100),           │
│     in-game debt ($20,000), round limits, turns, and bankruptcies.        │
│   • Lifetime: Temporary. Discarded or archived upon match completion.     │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                         Match Ends   │ (Win Condition Triggered)
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    THE REWARD BRIDGE (Atomic Settlement)                  │
│                                                                           │
│   • Pure payout function calculates winner prizes and participation XP.   │
│   • An atomic transaction writes the prize into the winner's WalletTable. │
│   • In-game ephemeral cash and debt are purged from the live match.       │
└───────────────────────────────────────────────────────────────────────────┘
```

### Why This Separation Is Mandatory:
1. **Competitive Fairness:** If persistent funds from `WalletTable` were used inside a match, a veteran player with 50 completed games would enter with \$50,000, while a newcomer enters with \$100, completely breaking game balance.
2. **Pedagogical Integrity:** Each match is a financial simulation sandbox. Starting stats must reflect the chosen **Persona** (e.g., a *Fresh Graduate* must experience high student debt and low cash regardless of who is playing).
3. **Clean Microservice / Bounded Context Boundaries:** The billing/account subsystem remains decoupled from game simulation rules.

---

## 3. Board Geometry & District Topology

- **Coordinate System:** A 2D Cartesian grid spanning 9×9 tiles:
  $$x \in [0, 8], \quad y \in [0, 8] \quad \implies \quad 81 \text{ total tiles}$$
- **Movement Rules (1-Step Free-Directional Movement):** Unlike Monopoly or traditional track-based roll-and-move games, players have **free-directional 1-step movement** into any of the 8 surrounding tiles (including diagonals):
  $$\max(|\Delta x|, |\Delta y|) = 1 \quad \text{(1-Step Chebyshev Distance)}$$
  Players choose their path one deliberate step at a time to route around unsteppable District Monuments and scout adjacent financial events, eliminating roll-and-move luck in favor of tactical risk planning.

- **Random Safe-Tile District Spawning (`spawn_helper`):**
  At match creation (`POST /games`), each participant (human and AI bots) is assigned a **distinct random district** via `random.sample(list(DistrictTypes), k=total_players)` and placed on a **random safe perimeter tile** (`not is_landmark and not has_event`) within that district. This prevents opening-turn clustering at `(0, 0)` and gives every match a fresh geographic opening.

- **Server-Side Fog-of-War (`mask_board_for_player`):**
  Event tiles display their presence (`has_event = True`) across the entire 9×9 board, but the server masks `event_type = None` for every tile outside the human player's 1-step Chebyshev range ($\max(|\Delta x|, |\Delta y|) > 1$) before serializing `GameSessionResponse.board`. Tiles within 1 step reveal their `event_type` so the player can scout adjacent Opportunities, Hazards, and Trade-Offs without being able to inspect distant events in DevTools.

- **3×3 Macro-District Topology & Unsteppable Landmark Hubs:**
  Each of the 9 districts spans a 3×3 square block ($9$ tiles per district $\times 9$ districts $= 81$ total tiles):
  - **Center Tile (`x % 3 == 1` and `y % 3 == 1`):** **District Landmark / Monument (Unsteppable Obstacle)**. Represents the architectural center (e.g. Bank Headquarters Tower, Central Market Plaza, Slums Informal Market). In the frontend, it renders as a dedicated district monument icon; in the backend, stepping onto it is rejected with `400 Bad Request`.
  - **Perimeter Tiles (8 Outer Tiles):** Divided between **Transit / Street Tiles** (safe passage, `event = None`) and **Event Encounter Tiles** (triggers financial decision events).

- **Visual Spatial Grid Architecture (9×9 City District Grid):**

```text
       x = 0     x = 1     x = 2   ║   x = 3     x = 4     x = 5   ║   x = 6     x = 7     x = 8
    ╔═════════════════════════════╬═════════════════════════════╬═════════════════════════════╗
y=0 ║  [ ⭐ ]    [ · ]     [ ⭐ ]  ║  [ · ]     [ ⭐ ]    [ · ]   ║  [ ⭐ ]    [ · ]     [ ⭐ ]  ║
    ║                                                                                         ║
y=1 ║  [ · ]    [ 🎓 ]    [ · ]   ║  [ ⭐ ]    [ 🏡 ]    [ · ]   ║  [ · ]    [ 🏦 ]    [ · ]   ║
    ║          UNIVERSITY                    RESIDENTIAL                          BANK        ║
y=2 ║  [ ⭐ ]    [ · ]     [ · ]   ║  [ · ]     [ · ]     [ ⭐ ]  ║  [ ⭐ ]    [ · ]     [ · ]   ║
    ╠═════════════════════════════╬═════════════════════════════╬═════════════════════════════╣
y=3 ║  [ · ]     [ ⭐ ]    [ · ]   ║  [ ⭐ ]    [ · ]     [ · ]   ║  [ · ]     [ ⭐ ]    [ · ]   ║
    ║                                                                                         ║
y=4 ║  [ ⭐ ]    [ 🛒 ]    [ · ]   ║  [ · ]     [ 🏛️ ]    [ ⭐ ]  ║  [ · ]     [ 💼 ]    [ ⭐ ]  ║
    ║            MARKET                      CITY CENTER                         OFFICE       ║
y=5 ║  [ · ]     [ · ]     [ ⭐ ]  ║  [ · ]     [ ⭐ ]    [ · ]   ║  [ ⭐ ]    [ · ]     [ · ]   ║
    ╠═════════════════════════════╬═════════════════════════════╬═════════════════════════════╣
y=6 ║  [ ⭐ ]    [ · ]     [ · ]   ║  [ · ]     [ ⭐ ]    [ · ]   ║  [ ⭐ ]    [ · ]     [ · ]   ║
    ║                                                                                         ║
y=7 ║  [ · ]     [ 🏚️ ]   [ ⭐ ]  ║  [ ⭐ ]    [ 🏥 ]    [ · ]   ║  [ · ]     [ 📈 ]    [ ⭐ ]  ║
    ║            SLUMS                         HOSPITAL                        INVESTMENT     ║
y=8 ║  [ · ]     [ ⭐ ]    [ · ]   ║  [ · ]     [ · ]     [ ⭐ ]  ║  [ · ]     [ ⭐ ]    [ · ]   ║
    ╚═════════════════════════════╩═════════════════════════════╩═════════════════════════════╝
```

- **Grid Legend & Tile Behaviors:**

| Symbol | Tile Type | Backend Logic | Frontend Display |
|:---:|:---|:---|:---|
| **`[ 🏛️ ]`** | **District Landmark** *(Center Tile)* | `is_landmark = True`<br>Unsteppable! Moving here returns `HTTP 400 Bad Request`. | Large iconic district monument (e.g. Bank Vault Tower, Belltower, City Hall). |
| **`[ ⭐ ]`** | **Event Encounter Tile** | `has_event = True`<br>Stepping here triggers a financial event (expense, loan, side hustle, etc.) + **Explanation Panel**. | Distinct colored badge / glow or interactive building icon. |
| **`[ · ]`** | **Transit Street Tile** | `has_event = False`, `event = None`<br>Safe passage; player moves without financial trigger. | Paved street / walkway tile. |

- **Procedural Seeded Board Generation & 5-Round Epoch Replenishment:**
  Instead of persisting 81 relational database rows per game, the board is generated deterministically in-memory using the session ID and a **5-round epoch** as the pseudorandom seed:
  $$\text{epoch} = \lfloor (\text{current\_round} - 1) / 5 \rfloor, \quad \text{Seed} = \text{GameSession.id} + \text{epoch} \times 10000$$
  - **Dynamic Event Distribution:** For each district, `generate_board(seed, consumed_tiles)` samples 2 to 4 events from `DISTRICT_EVENT_POOLS` and distributes them among the 8 perimeter tiles.
  - **Event Consumption (`consumed_tiles`):** Whenever a player or bot triggers an event at `(x, y)`, `"x,y"` is appended to `GameSession.consumed_tiles` (JSON column). Subsequent calls to `generate_board()` suppress consumed coordinates (`has_event = False`, `event_type = None`).
  - **5-Round Replenishment:** Upon entering Round 6, 11, and 16 (`(current_round - 1) % 5 == 0`), `consumed_tiles` resets to `[]` and the incremented `epoch` populates fresh event tiles across all 9 districts so 20-round matches never run dry.

- **Persona Eligibility & Asymmetric Event Interaction:**
  Not all financial events apply uniformly to every persona. The event resolution engine applies two layers of filtering:
  1. **Hard Eligibility Gates (`eligible_personas`):**
     - Events that assume specific structural liabilities or assets (e.g., *Student Loan Debt Forgiveness* is strictly gated to `FRESH_GRADUATE` and `DEBT_SURVIVOR`; *Mortgage Refinancing* is strictly gated to `FAMILY`). Ineligible personas encounter a fallback standard district event.
     - Immune personas: `DEBT_SURVIVOR` is completely immune to predatory payday loan traps in the Slums.
  2. **Soft Asymmetric Modifiers (Passive Multipliers):**
     - All players can encounter the event, but personas receive modified payouts or discounts based on their archetype (e.g., `FREELANCER` rolls for double payout on Market/Office side hustles; `FRESH_GRADUATE` pays 50% tuition on University upskilling; `FAMILY` receives Child Tax Credit bonuses on City Center taxes).

### The 9 City Districts & Event Catalogs:

| District | Financial Theme | Negative Events (Hazards & Liabilities) | Positive Events (Windfalls & Opportunities) |
|---|---|---|---|
| **Market** *(Milestone 4)* | Cost of Living & Commerce | • **Grocery Inflation Spike:** Essential staples cost surge ($-\$150$ cash).<br>• **Appliance Breakdown:** Emergency refrigerator/stove repair ($-\$400$ cash).<br>• **Impulse Retail Trap:** Flash consumer electronics sale ($-\$350$ cash). | • **Weekend Side Hustle Gig:** Freelance market stall ($+\$300$ cash; $2\times$ for Freelancer).<br>• **Bulk Wholesaler Discount:** Co-op membership savings ($+\$150$ cash saved).<br>• **Cashback Credit Rewards:** Responsible card rewards ($+\$75$ cash). |
| **Bank** *(Milestone 4)* | Credit & Liquidity | • **Overdraft / Monthly Account Fee:** Failing minimum balance ($-\$35$ cash).<br>• **High-Interest Emergency Line:** 24% APR credit line ($+\$1,000$ cash, $+\$1,240$ debt).<br>• **Credit Utilization Rate Hike:** High balance raises loan rate ($-\$100$ cash). | • **High-Yield Savings Payout:** APY yield on liquid cash reserves ($+\$120$ cash).<br>• **Debt Refinancing Offer:** Refinance high-interest debt down ($-\$1,000$ principal debt).<br>• **CD Maturity Bonus:** Fixed deposit term matures with bonus yield ($+\$250$ cash). |
| **Residential** *(Milestone 4)* | Shelter & Real Estate | • **Sudden Rent Hike:** Landlord lease increase ($-\$300$ cash).<br>• **Security Deposit Forfeiture:** Wear-and-tear penalty ($-\$500$ cash).<br>• **Emergency Plumbing Assessment:** Unplanned building pipe burst ($-\$400$ cash). | • **Roommate Sublet Income:** "House hacking" spare room rental ($+\$450$ cash).<br>• **Early Lease Renewal Bonus:** Tenant incentive discount ($+\$250$ cash).<br>• **Home Equity Gain:** Real estate market surge (Family persona only: $+\$2,000$ net worth). |
| **University** | Education & Human Capital | • **Student Loan Interest Capitalization:** Unpaid loan accrues daily interest ($-\$250$ cash or $+\$250$ debt).<br>• **Textbook & Lab Fee Spike:** Mandatory curriculum charge ($-\$200$ cash). | • **Career Upskill Certificate:** Trade cash for higher income tier ($-\$800$ cash $\implies +\$300$/turn salary; 50% discount for Fresh Graduate).<br>• **Merit Academic Grant:** Research stipend bonus ($+\$500$ cash). |
| **City Center** | Governance & Civic Duty | • **Tax Audit Penalty:** Disallowed deduction fine ($-\$500$ cash).<br>• **Municipal Parking Citation:** Parking ticket penalty ($-\$100$ cash). | • **Tax Refund Payout:** Overwithholding return ($+\$600$ cash; $+\$1,200$ for Family).<br>• **Small Business Grant:** Municipal stimulus subsidy ($+\$1,000$ cash). |
| **Office** | Labor & Career | • **Corporate Downsizing / Furlough:** Temporary unpaid leave ($-\$600$ salary).<br>• **Health Deductible Hit:** Out-of-pocket payroll deduction ($-\$250$ cash). | • **Quarterly Performance Bonus:** Merit bonus ($+\$800$ cash).<br>• **Career Promotion:** Permanent raise tier ($+\$400$/turn income). |
| **Slums** | High Risk & Distress | • **Predatory Payday Loan Trap:** 400% APR loan ($+\$300$ cash, $+\$600$ debt; Debt Survivor immune).<br>• **Street Robbery / Loss:** Uninsured cash loss ($-\$200$ cash). | • **Informal Street Market Flipping:** High-margin salvage sale ($+\$500$ cash).<br>• **Debt Forgiveness Lottery:** Non-profit wipes delinquent debt ($-\$1,500$ debt). |
| **Hospital** | Healthcare & Reserves | • **Emergency Room Visit:** Out-of-network medical charge ($-\$1,200$ cash or debt).<br>• **Prescription Drug Price Spike:** Specialty medication bill ($-\$300$ cash). | • **Preventive Wellness Rebate:** Insurance wellness reward ($+\$200$ cash).<br>• **HSA Rollover Bonus:** Tax-free healthcare surplus ($+\$400$ cash). |
| **Investment** | Capital Markets & Growth | • **Market Correction / Bear Dip:** Portfolio paper loss ($-\$600$ net worth).<br>• **High Expense Ratio Fee:** Managed fund drag fee ($-\$150$ cash). | • **Dividend Reinvestment Payout:** Passive cash distribution ($+\$350$ cash).<br>• **Bull Market Rally:** Index fund capital appreciation ($+\$1,000$ net worth). |

---

## 4. Persona Design (Asymmetric Financial Archetypes)

Every session accommodates 2 to 4 players. Each player selects a distinct financial persona with asymmetric starting balances, income dynamics, and special passive abilities:

| Persona | Starting Cash | Starting Debt | Income per Turn | Special Passive Ability |
|---|---|---|---|---|
| **Fresh Graduate** | Low (\$100) | High (\$20,000 student loans) | Small, stable (\$1,500) | **Upskill:** Discounted tuition fees on University tiles; higher salary yield from education. |
| **Freelancer** | Medium (\$2,500) | Low (\$5,000) | Highly volatile (\$500 – \$4,500) | **Hustle:** Can trigger "Hustle" on Market and Office tiles to roll for double income. |
| **Family** | High (\$15,000) | High (\$150,000 mortgage) | Moderate, stable (\$3,500) | **Child Tax Credit:** Automatic deduction bonuses on City Center tax tiles. |
| **Debt Survivor** | Low (\$50) | High (\$65,000 bad credit debt) | Modest, stable (\$1,800) | **Street Smart:** Immune to predatory payday loan traps in the Slums district. |

---

## 5. Win Conditions & Round Lifecycle

A session concludes immediately when either of the following two conditions is satisfied:

1. **Elimination by Bankruptcy (Sudden Death):**
   - If a player's cash balance drops below \$0 and their liquidated net worth cannot service their immediate debt obligations, the player is declared **Bankrupt**.
   - If only one non-bankrupt player remains, the survivor wins the match instantly.
2. **Round Limit (Wealth Accumulation):**
   - Sessions have a defined round cap (default: $R_{\max} = 20$ rounds).
   - Once round 20 concludes, all assets and liabilities are tallied.
   - The player with the highest **Net Worth** wins:
     $$\text{Net Worth} = \text{Cash} + \sum \text{Asset Values} - \text{Total Outstanding Debt}$$

---

## 6. The Educational Core: Explanation Panels

Every tile event in the Finance Simulator pairs a gameplay mechanic with an **Explanation Panel**. This ensures the game functions as an active teaching vehicle rather than just an abstract math puzzle.

```json
{
  "event_type": "STUDENT_LOAN_INTEREST",
  "cash_delta": -250.0,
  "explanation_panel": {
    "title": "Understanding Compound Interest on Student Loans",
    "concept": "Unsubsidized vs. Subsidized Debt",
    "lesson": "While you are studying or in grace periods, unsubsidized loans continue accruing daily interest. When unpaid, this interest capitalizes (adds to your principal), meaning you end up paying interest on interest.",
    "actionable_takeaway": "Paying even small interest payments during low-income periods stops runaway debt capitalization."
  }
}
```

---

## 7. Domain Model & Relational Schema Design

### A. Outer Loop Models (`app/models/`)
- **`AccountTable`**:
  - `id: int` (Primary Key)
  - `username: str` (Unique)
  - `email: str` (Unique)
  - `age: int`
  - `hashed_password: str`
  - `has_seen_tutorial: bool` (Default: `False`, synced via `PATCH /user/me/tutorial`)
- **`WalletTable`**:
  - `id: int` (Primary Key)
  - `account_id: int` (Foreign Key $\to$ `accounttable.id`)
  - `balance: float` (Default: `0.0`, persistent meta-currency)
- **`InventoryPersona`** *(Possessions / Unlocks)*:
  - `id: int` (Primary Key)
  - `account_id: int` (Foreign Key $\to$ `accounttable.id`)
  - `persona: PersonaTypes` (Enum)
  - `unlocked_at: datetime`
  - *Constraints:* `UniqueConstraint("account_id", "persona")`
  - *Invariant:* `FRESH_GRADUATE` is automatically seeded upon account registration.

### B. Inner Loop Models (`app/models/`)
- **`GameSession`**:
  - `id: int` (Primary Key)
  - `status: GameStatus` (`PENDING`, `ACTIVE`, `COMPLETED`, `ABANDONED`)
  - `current_round: int` (Default: `1`)
  - `max_rounds: int` (Default: `20`)
  - `current_player_index: int` (Turn tracker: `0` to $N-1$)
  - `has_moved: bool` (Default: `False`, enforces one move per turn before `/advance`)
  - `consumed_tiles: list[str]` (JSON column, default `[]`, tracks triggered `"x,y"` event tiles within the current 5-round epoch)
  - `winner_id: int | None` (Plain integer reference to winning `player.id`; avoids circular DDL foreign key constraints)
  - `created_at: datetime`
- **`Player`**:
  - `id: int` (Primary Key)
  - `game_id: int` (Foreign Key $\to$ `gamesession.id`)
  - `account_id: int | None` (Foreign Key $\to$ `accounttable.id`, nullable for AI/guest bots)
  - `persona: PersonaTypes` (`fresh_graduate`, `freelancer`, `family`, `debt_survivor`)
  - `x: int` (0..8)
  - `y: int` (0..8)
  - `cash: float` (Ephemeral in-match liquidity)
  - `debt: float` (Ephemeral in-match liabilities)
  - `net_worth: float` (Computed: $\text{Cash} - \text{Debt}$)
  - `is_bankrupt: bool` (Default: `False`)

### C. Inner Loop Schemas (`app/schemas/game.py`)
- **`ExplanationPanel`**: Educational payload returned by all game events (`title`, `concept`, `lesson`, `actionable_takeaway`).
- **`Tile`**: Board coordinate unit (`district: DistrictTypes`, `x: int = Field(ge=0, le=8)`, `y: int = Field(ge=0, le=8)`).
- **`TileEvent`**: Polymorphic discriminated union tagged by `event_type` (`BankLoanEvent`, `MarketExpenseEvent`, `ResidentialRentEvent`).

---

## 8. RESTful Engine API Specification

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/games` | Creates a new session, assigns personas, spawns players in distinct random districts on safe tiles, seeds 9×9 district layout with Fog-of-War masking. |
| `GET` | `/games/{id}` | Fetches masked board state, player positions, round number, and turn indicators. |
| `POST` | `/games/{id}/actions` | Submits a 1-step player move ($\max(|\Delta x|, |\Delta y|) = 1$), triggers and consumes tile event, returns state + explanation panel. |
| `POST` | `/games/{id}/advance` | Closes active player turn, advances player index or round counter, triggers periodic interest/salary, replenishes board every 5 rounds, executes AI bots, checks win condition. |
| `POST` | `/games/{id}/quit` | Abandons an active match (`status = ABANDONED`) for an authorized participant. |

### Two-Phase Turn Execution Lifecycle (`POST /actions` $\to$ `POST /advance`)
Each player turn is intentionally split into two decoupled phases rather than a single monolithic move call:

```text
1. POST /games/{id}/actions   ──►  Spatial & Event Phase
                                   • Validates turn ownership, movement bounds, and landmark obstacles.
                                   • Updates (x, y) and resolves any TileEvent + ExplanationPanel.
                                   • Turn index remains UNCHANGED so the player can read the lesson
                                     or take follow-up actions before ending their turn.
                 │
                 ▼
2. POST /games/{id}/advance   ──►  Temporal & Settlement Phase
                                   • Executes strictly in Compute → Derive → Evaluate → Transition order:
                                     1. Compute: Add per-turn persona income + compound debt interest (× 1.02).
                                     2. Derive: Recalculate `net_worth = cash - debt`.
                                     3. Evaluate: Flag bankrupt players (`cash < 0 and net_worth < 0`).
                                     4. Transition: Rotate `current_player_index`, increment `current_round`
                                        on wrap-around, and check win conditions (last survivor OR round limit).
```

---

## 9. Architectural Decision Records (ADRs)

### ADR-001: Separation of Ephemeral In-Game Economics from Persistent Wallet
- **Context:** The application previously had a `WalletTable` tied to user accounts. We needed to decide whether `WalletTable` directly funds in-game board moves or if in-game funds are independent.
- **Decision:** Strictly isolate in-game money into `Player.cash` and `Player.debt`. Maintain `WalletTable` exclusively as an Outer-Loop meta-progression store (match rewards, cosmetics, persona unlocks).
- **Consequences:** Eliminates pay-to-win dynamics, preserves educational balancing across all personas, and ensures clean database transactions.

### ADR-002: Python String-Backed Enums (`(str, Enum)`) for Personas and Game State
- **Context:** SQLModel models require serializable types that cleanly translate into PostgreSQL columns and OpenAPI JSON schemas.
- **Decision:** All enumeration types (`PersonaTypes`, `GameStatus`, `DistrictType`) inherit from both `str` and `Enum`.
- **Consequences:** Stored natively as `VARCHAR` in PostgreSQL without custom dialect migrations; serializes seamlessly into plain JSON strings without requiring custom Pydantic encoders.

### ADR-003: Pure Function State Transitions for Game Turn Resolution
- **Context:** Complex game engines often suffer from state mutation bugs when event handling, movement, and interest recalculations are scattered across endpoints.
- **Decision:** Implement turn resolution as a pure state transition pipeline. Given a `GameState` and a `PlayerAction`, a deterministic reducer returns the `NextGameState` and an `EventOutcome` payload.
- **Consequences:** Radical simplicity in writing hermetic unit tests with `pytest`, complete auditability, and zero side-effect corruption during network retries.

### ADR-004: Circular DDL Dependency Avoidance on `GameSession.winner_id`
- **Context:** `Player` holds a foreign key to `GameSession` (`game_id`). If `GameSession` simultaneously enforces a hard relational foreign key on `winner_id -> player.id`, table initialization via `metadata.create_all()` faces a mutual dependency lock.
- **Decision:** Model `GameSession.winner_id` as a plain `int | None = Field(default=None)` without an explicit DDL foreign key constraint.
- **Consequences:** Eliminates circular table creation errors during migrations and tests while retaining relational lookups at the application layer.

### ADR-005: Dedicated Join Table for Personas and Uniform Starter Seeding
- **Context:** We needed an architectural mechanism to govern which personas an account owns and can select in a match.
- **Decision:** Implement a dedicated `AccountPersona` join table (`account_id`, `persona`, `unlocked_at`) and automatically insert `FRESH_GRADUATE` upon account registration.
- **Consequences:** Enforces relational normalization, clean `UniqueConstraint("account_id", "persona")`, and removes conditional branching in game validation code (the game engine queries `AccountPersona` uniformly for all personas).

### ADR-006: Deterministic Turn Sequences via Explicit Primary Key Ordering
- **Context:** `GameSession.current_player_index` tracks whose turn it is using a 0-based integer offset into the match's player roster. The ANSI SQL standard and PostgreSQL MVCC do not guarantee row order on `SELECT * FROM player WHERE game_id = ?` without an explicit `ORDER BY`. Row updates (e.g. updating cash balances) rewrite rows to new physical heap pages, causing non-deterministic player array ordering across turns.
- **Decision:** Enforce `.order_by(Player.id)` on all queries fetching match player lists.
- **Consequences:** Guarantees 100% deterministic, immutable turn progression matching the creation order of players throughout the entire session lifecycle.

### ADR-007: Procedural Seeded Board Generation via Deterministic Seed (`game.id`)
- **Context:** Placing distinct events randomly across 81 tiles for every game creates high replayability, but persisting 81 relational rows per game creates heavy database write I/O, storage bloat, and migration overhead.
- **Decision:** Adopt the "Slay the Spire" seeded generation pattern. Use the integer `GameSession.id` as the random seed (`random.Random(game.id)`).
- **Consequences:** Eliminates database I/O entirely for board tiles. Board generation is a pure mathematical function: `generate_board(game.id)` produces the exact same layout across all turns, reloads, and replays while remaining completely unique between different game sessions.

### ADR-008: Two-Phase Turn Architecture (`POST /actions` vs. `POST /advance`)
- **Context:** Combining board movement, tile event triggers, periodic income/interest settlement, and turn rotation into one endpoint prevents the UI from pausing on the educational `ExplanationPanel` and blocks future multi-action turns (e.g., move $\to$ accept loan $\to$ pay debt).
- **Decision:** Decouple each turn into an interactive Action Phase (`POST /games/{id}/actions`) that owns spatial/event state and an explicit Settlement Phase (`POST /games/{id}/advance`) that owns temporal/lifecycle state following the **Compute $\to$ Derive $\to$ Evaluate $\to$ Transition** pipeline.
- **Consequences:** Gives players breathing room to read educational lessons, supports multi-action extensibility, isolates accounting bugs from movement bugs, and ensures clean mid-turn crash recovery via `GET /games/{id}`.


### ADR-009: 1-Step Chebyshev Movement & Server-Side Fog-of-War (`mask_board_for_player`)
- **Context:** 2-step movement let players cross districts too quickly, while hiding all event types made stepping onto tiles feel like blind luck.
- **Decision:** Restrict movement to strictly 1 step ($\max(|\Delta x|, |\Delta y|) = 1$, 8 surrounding tiles excluding District Monuments) and mask `Tile.event_type = None` on the server for all tiles at Chebyshev distance $> 1$ from the human player while revealing `event_type` for adjacent tiles.
- **Consequences:** Turns movement into tactical short-range scouting while preventing DevTools snooping of distant event tiles.

### ADR-010: Zero-Table Event Consumption & 5-Round Epoch Replenishment
- **Context:** Static event tiles allowed players to farm the same positive tile repeatedly, while permanently depleting tiles without replenishment left late rounds empty.
- **Decision:** Store consumed coordinates in `GameSession.consumed_tiles` (JSON column) and derive the board seed from `game.id + ((current_round - 1) // 5) * 10000`, resetting `consumed_tiles = []` upon entering Rounds 6, 11, and 16.
- **Consequences:** Preserves zero-table procedural board generation while preventing infinite tile farming and keeping all 20 rounds lively.

### ADR-011: Distinct Random District Safe-Tile Spawning (`spawn_helper`)
- **Context:** Spawning all players at `(0, 0)` caused visual overlap and identical opening routes every match.
- **Decision:** Sample `k = total_players` unique districts from `DistrictTypes` at game creation and place each player on a random safe perimeter tile (`not is_landmark and not has_event`).
- **Consequences:** Eliminates starting-tile congestion and creates varied opening-round routing decisions across matches.
