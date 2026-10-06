# Three Projects to Accomplish

## 1. Recursive Website
**Goal:** a site about recursion that is itself built from recursion.

- **Concept:** the site is a fractal. Every page contains a smaller copy of the whole structure, following a base case and a recursive case.
- **Content:** recursion topics such as trees, backtracking, dynamic programming, divide and conquer, and recursive descent parsing, explained through easy-to-understand graphs and text.
- **Recursive navigation:** opening a topic pushes a "stack frame," going back pops it, and a visible stack panel replaces breadcrumbs. The URL encodes the stack. Menus nest infinitely.
- **Recursive interaction:** clicking a term expands a nested explanation inside the current one. The base case is a plain one-sentence definition. Quizzes can nest too, since each answer's explanation can be a short quiz.
- **Extras:** a "view this page's structure" toggle, a stack-overflow easter egg at max depth, and later a call-tree visualizer (Fibonacci, Hanoi).
- **FastAPI/Pydantic role:** a recursive Pydantic model (`Concept` with `children: list[Concept]`), a `GET /concepts/{slug}` endpoint, and later a MySQL table with `parent_id` fetched via `WITH RECURSIVE`.
- **Caveats:** a depth cap is required to avoid freezing the browser, and writing the content takes longer than expected. Start with 5 concepts and 2 levels of nesting.

## 2. Finance Simulator
**Goal:** teach how banking and personal finance work by letting users live a citizen's financial life.

- **Gameplay:** the player plays through months as a `Citizen`. Events occur (paycheck, rent, emergency bill, tax deadline, card offer), the player chooses, and an explanation panel shows the consequences. Possible personas: fresh graduate with student loans, freelancer, family with a mortgage, someone recovering from debt.
- **Visuals (React Flow):** nodes for Employer, Checking, Savings, Credit Card, Landlord, Tax Authority, Investments, and Loan, with animated, labeled edges for money flows. Nodes show live balances and turn red when in trouble.
- **Classes and Pydantic:**
  - `Account` inheritance (`Checking`, `Savings`, `CreditCard`, `Loan`, `Investment`)
  - Discriminated unions for `Event` and `Action` types
  - Validators for invariants (no overspending, valid transfers)
  - Computed fields (net worth, debt-to-income, savings rate, credit score)
  - Strategy classes for tax brackets, interest, and credit scoring
- **FastAPI role:** the server is the game engine (`POST /games`, `GET /games/{id}`, `POST /games/{id}/actions`, `POST /games/{id}/advance`), with state transitions as a pure function and saves stored in MySQL.
- **Caveats:** taxes are jurisdiction-specific, so pick one country first. Cite sources and add an "educational, not financial advice" note. Keep the scope small at first.
- **First version:** one persona, three accounts, four event types, a React Flow graph, and an explanation panel.

## 3. Code Execution with Visual Tracing
**Goal:** a site where users write code and see *how* it runs, not just whether it passes.

- **Concept:** most online judges (LeetCode, Judge0) only report correct or wrong. This one shows a step-by-step visual trace: the call tree, the stack, and variable changes, drawn as nodes. It also shows what happens when the code errors, including where it failed.
- **Link to project 1:** the recursion call-tree visualizer could be its first feature.
- **Backend challenges (the "huge" part):**
  - Sandboxing untrusted code (containers, gVisor, or Firecracker) with CPU, memory, and time limits and no network
  - A job queue and result streaming
  - Abuse prevention
  - Deployment and observability, which fits your DevOps learning plan
- **Caveats:** running strangers' code is a real security risk, so build isolation first. Start with one language and a thin end-to-end version before adding breadth.

---

# Optional Projects

## Mystic Chess
A magical chess game with custom pieces (pawns, knights, rooks, witches, assassins, defenders, kings, queens, emperors, empresses, and more). As just a list of classes, it's about as hard as your first two projects, and chess variants already exist (Lichess variants, Pychess, Fairy-Stockfish). It becomes a strong project if built around:
- Server-authoritative real-time multiplayer over WebSockets, with reconnection and spectators
- Pieces defined as data (Pydantic models for movement and abilities, interpreted by a rules engine), ideally with a custom piece and army designer
- Matchmaking and Elo/Glicko ratings
- Event-sourced game history for replays
- Bot-vs-bot simulation for balance testing, plus a minimax AI for single-player
- Deployment and observability

Start with 6 to 8 pieces and write a clear rules spec before coding.

## Multiplayer Economy Simulation
An extension of the finance simulator where many players share one economy, trading, lending, and reacting to shared events like inflation. The architecture is deep: event sourcing, a strictly consistent ledger, concurrency control, and WebSocket fan-out. It's less original as a category, but it makes a good follow-up once project 2 is done.

---
