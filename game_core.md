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
- **Movement Rules (Free Movement):** Unlike Monopoly or traditional track-based roll-and-move games, players have **free-directional movement** up to 2 squares per turn:
  $$\max(|\Delta x|, |\Delta y|) \le 2 \quad \text{(Chebyshev Distance)}$$
  $$\Delta x \ne 0 \quad \text{or} \quad \Delta y \ne 0 \quad \text{(Stationary turns prohibited)}$$
  Players choose their path to strategically target or avoid specific financial districts, eliminating roll-and-move luck in favor of deliberate financial risk planning.

- **3×3 Macro-District Topology & Unsteppable Landmark Hubs:**
  Each of the 9 districts spans a 3×3 square block ($9$ tiles per district $\times 9$ districts $= 81$ total tiles):
  - **Center Tile (`x % 3 == 1` and `y % 3 == 1`):** **District Landmark / Monument (Unsteppable Obstacle)**. Represents the architectural center (e.g. Bank Headquarters Tower, Central Market Plaza, Slums Informal Market). In the frontend, it renders as a dedicated district monument icon; in the backend, stepping onto it is rejected with `400 Bad Request`.
  - **Perimeter Tiles (8 Outer Tiles):** Divided between **Transit / Street Tiles** (safe passage, `event = None`) and **Event Encounter Tiles** (triggers financial decision events).

### The 9 City Districts:

| District | Financial Theme | Core Tile Events & Mechanics |
|---|---|---|
| **University** | Education & Human Capital | Student loan interest, tuition costs, upskill opportunities (trading cash/debt for permanent income raises). |
| **Residential** | Shelter & Real Estate | Rent charges, security deposits, home purchase opportunities, mortgages, property tax hits. |
| **Bank** | Credit & Liquidity | Personal loans, credit card lines, interest rate adjustments, credit score evaluations. |
| **Market** | Cost of Living & Commerce | Everyday expenses, grocery price volatility, side hustle income gigs. |
| **City Center** | Governance & Civic Duty | Income tax filing, property tax audits, municipal welfare grants, small business subsidies. |
| **Office** | Labor & Career | Regular salary paychecks, performance bonuses, corporate restructuring, sudden layoff events. |
| **Slums** | High Risk & Distress | High-interest predatory payday loans, informal street economy gigs, uncollectible debt. |
| **Hospital** | Healthcare & Emergency Reserves | Unplanned medical emergencies, emergency room bills, health insurance premium deductibles. |
| **Investment** | Capital Markets & Compounding | Stock purchases, dividend distributions, bear/bull market swings, index fund passive income. |

---

## 4. Persona Design (Asymmetric Financial Archetypes)

Every session accommodates 2 to 4 players. Each player selects a distinct financial persona with asymmetric starting balances, income dynamics, and special passive abilities:

| Persona | Starting Cash | Starting Debt | Income per Turn | Special Passive Ability |
|---|---|---|---|---|
| **Fresh Graduate** | Low (\$100) | High (\$20,000 student loans) | Small, stable (\$1,500) | **Upskill:** Discounted tuition fees on University tiles; higher salary yield from education. |
| **Freelancer** | Medium (\$2,500) | None (\$0) | Highly volatile (\$500 – \$4,500) | **Hustle:** Can trigger "Hustle" on Market and Office tiles to roll for double income. |
| **Family** | High (\$5,000) | Medium (\$150,000 mortgage) | Moderate, stable (\$3,500) | **Child Tax Credit:** Automatic deduction bonuses on City Center tax tiles. |
| **Debt Survivor** | Low (\$300) | High (\$15,000 bad credit debt) | Modest, stable (\$1,800) | **Street Smart:** Immune to predatory payday loan traps in the Slums district. |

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
  - `hashed_password: str`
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
| `POST` | `/games` | Creates a new session, assigns personas to players, seeds 9×9 district layout. |
| `GET` | `/games/{id}` | Fetches full board state, player positions, round number, and turn indicators. |
| `POST` | `/games/{id}/actions` | Submits a player move $(\Delta x, \Delta y \le 2)$, triggers tile event, returns state + explanation panel. |
| `POST` | `/games/{id}/advance` | Closes active player turn, advances player index or round counter, triggers periodic interest/salary, checks win condition. |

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
