import random
from app.schemas.game import PlayerActionRequest, PlayerActionResponse, MarketExpenseEvent, UniversityEvent, ExplanationPanel, BankLoanEvent, ResidentialRentEvent
from app.schemas.game import GameSessionResponse
from app.schemas.game import Tile
from app.models.enums import DistrictTypes
from app.models.enums import GameStatus
from app.models.enums import PersonaTypes
from app.models.player import Player
from app.models.game_session import GameSession
from app.core.exception import AppError
from app.models.inventory_persona import InventoryPersona
from app.models.account import AccountTable
from app.schemas.game import GameCreate
from sqlmodel import Session, select


FLAT_RATE = 1.02

PERSONA_STARTING_STATS: dict[PersonaTypes, dict[str, float]] = {
    PersonaTypes.FRESH_GRADUATE: {
        "cash": 100.0,
        "debt": 20000.0,
        "net_worth": -19900.0,
    },
    PersonaTypes.FAMILY: {
        "cash": 15000.0,
        "debt": 150000.0,
        "net_worth": -135000.0,
    },
    PersonaTypes.FREELANCER: {
        "cash": 2500.0,
        "debt": 5000.0,
        "net_worth": -2500.0,
    },
    PersonaTypes.DEBT_SURVIVOR: {
        "cash": 50.0,
        "debt": 65000.0,
        "net_worth": -64950.0,
    },
}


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
    ]
}


def create_game_with_bots(
    session: Session, game_in: GameCreate, current_user: AccountTable
):
    unlocked_persona = session.exec(
        select(InventoryPersona).where(
            InventoryPersona.account_id == current_user.id,
            InventoryPersona.persona == game_in.persona,
        )
    ).first()

    if not unlocked_persona:
        raise AppError("You do not own this persona", status_code=403)

    game = GameSession(status=GameStatus.ACTIVE, current_round=1, max_rounds=20)
    session.add(game)
    session.flush()

    player_stat = PERSONA_STARTING_STATS[game_in.persona]

    player = Player(
        game_id=game.id,
        account_id=current_user.id,
        persona=game_in.persona,
        x=0,
        y=0,
        **player_stat
    )
    session.add(player)

    # List all players
    all_players: list[Player] = [player]

    # The game does not allow two or more players having the same persona, at least for now.
    other_personas = [p for p in PersonaTypes if p != game_in.persona]

    # No account_id for bots
    for i in range(1, game_in.total_players):
        bot_persona = other_personas[(i - 1) % len(other_personas)]
        bot_stat = PERSONA_STARTING_STATS[bot_persona]
        bot = Player(
            game_id=game.id, account_id=None, persona=bot_persona, x=0, y=0, **bot_stat
        )
        session.add(bot)
        all_players.append(bot)

    session.commit()
    session.refresh(game)

    # Everything in Players is fully refresh
    players = session.exec(select(Player).where(Player.game_id == game.id)).all()

    board = generate_board(game.id)

    return GameSessionResponse(
        id=game.id,
        status=GameStatus.ACTIVE,
        current_round=game.current_round,
        max_rounds=game.max_rounds,
        current_player_index=game.current_player_index,
        players=players,
        board=board,
    )


def generate_board(seed: int):

    # seed is the game ID
    rng = random.Random(seed)

    tiles: list[Tile] = []

    # Build the District Layout: Starting from Top-left District
    for row in range(3):
        for col in range(3):
            base_x = col * 3
            base_y = row * 3

            district = DISTRICT_LAYOUT[row][col]

            # Build the Perimeter
            perimeter = []
            for dy in range(3):
                for dx in range(3):
                    if dy == 1 and dx == 1:
                        continue
                    
                    perimeter.append((base_x + dx, base_y + dy))

            # Build the Tiles with Events: Starting from the Top-left most
            pool = DISTRICT_EVENT_POOLS.get(district, [])

            # Pick 2-4 tiles and corresponding events
            num_events = min(rng.randint(2, 4), len(pool))
            chosen_tiles = rng.sample(perimeter, k=num_events)
            chosen_events = rng.sample(pool, k=num_events)

            # Map each chosen tile to a corresponding event
            tile_event_map = dict(zip(chosen_tiles, chosen_events))
            for dy in range(3):
                for dx in range(3):
                    x = base_x + dx
                    y = base_y + dy
                    is_center = (dx == 1 and dy == 1)

                    tile_event = tile_event_map.get((x, y))

                    tiles.append(
                        Tile(
                            x=x,
                            y=y,
                            district=district,
                            is_landmark=is_center,
                            has_event=(tile_event is not None),
                            event_type=tile_event
                        )
                    )                

    return tiles


def get_game_session_with_id(session: Session, game_id: int):
    current_game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not current_game:
        raise AppError("Game session not found", status_code=404)

    players = session.exec(select(Player).where(Player.game_id == game_id)).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    board = generate_board(current_game.id)

    return GameSessionResponse(
        players=players, board=board, **current_game.model_dump()
    )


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
    
    return None


def execute_player_action(
    session: Session,
    game_id: int,
    action_in: PlayerActionRequest,
    current_user: AccountTable,
):
    game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not game:
        raise AppError("Game session not found", status_code=404)

    if game.status != GameStatus.ACTIVE:
        raise AppError("Game already finished", status_code=409)

    players = session.exec(
        select(Player).where(Player.game_id == game_id).order_by(Player.id)
    ).all()

    if not players:
        raise AppError("Players not found", status_code=404)

    active_player = players[game.current_player_index]

    if active_player.account_id != current_user.id:
        raise AppError("It is not your turn", status_code=403)

    x_delta = abs(action_in.target_x - active_player.x)
    y_delta = abs(action_in.target_y - active_player.y)

    if (y_delta > 2 or x_delta > 2) or (y_delta == 0 and x_delta == 0):
        raise AppError(
            "Invalid movement: must move between 1 and 2 squares", status_code=400
        )

    if action_in.target_x % 3 == 1 and action_in.target_y % 3 == 1:
        raise AppError("Cannot step on the District Landmark", status_code=400)

    district = DISTRICT_LAYOUT[action_in.target_y // 3][action_in.target_x // 3]

    active_player.x = action_in.target_x
    active_player.y = action_in.target_y

    board = generate_board(game.id)

    destination_tile = next((t for t in board if t.x == action_in.target_x and t.y == action_in.target_y), None)

    event = None
    if destination_tile and destination_tile.has_event and destination_tile.event_type:
        event = resolve_tile_event(destination_tile.event_type, active_player)
        if event:
            active_player.cash += event.cash_delta
            active_player.debt += event.debt_delta
            active_player.income_bonus += event.income_delta
            active_player.net_worth = active_player.cash - active_player.debt

    
    session.add(active_player)
    session.commit()
    session.refresh(active_player)

    return PlayerActionResponse(
        player=active_player,
        event=event,
        district=district
    )


def advance_game(session: Session, game_id: int, current_user: AccountTable):
    game = session.exec(select(GameSession).where(GameSession.id == game_id)).first()

    if not game:
        raise AppError("Game session does not exist", status_code=404)

    if game.status != GameStatus.ACTIVE:
        raise AppError("Game is finished", status_code=409)

    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    if not any(p.account_id == current_user.id for p in players):
        raise AppError("You are not a participant in this game", status_code=403)

    active_player = players[game.current_player_index]

    if active_player.account_id is not None and active_player.account_id != current_user.id:
        raise AppError("It is not your turn", status_code=403)

    game.current_player_index = (game.current_player_index + 1) % len(players)

    if game.current_player_index == 0:
        game.current_round += 1

    active_player.cash += get_persona_income(active_player.persona) + active_player.income_bonus

    if active_player.debt > 0:
        active_player.debt *= FLAT_RATE

    active_player.net_worth = active_player.cash - active_player.debt

    for player in players:
        if player.cash < 0 and player.net_worth < 0:
            player.bankrupt = True

        session.add(player)
    
    survivors = [p for p in players if not p.bankrupt]

    if len(survivors) == 1:
        game.status = GameStatus.COMPLETED
        game.winner_id = survivors[0].id
    elif len(survivors) == 0:
        game.status = GameStatus.COMPLETED
        game.winner_id = None
    elif game.current_round > game.max_rounds:
        game.status = GameStatus.COMPLETED
        winner = max(survivors, key=lambda p: p.net_worth)
        game.winner_id = winner.id

    session.add(game)
    session.commit()
    session.refresh(game)
    
    players = session.exec(select(Player).where(Player.game_id == game_id).order_by(Player.id)).all()

    return GameSessionResponse(
        players=players,
        board=generate_board(game.id),
        **game.model_dump(),
    )


def get_persona_income(persona: PersonaTypes):
    if persona == PersonaTypes.FREELANCER:
        return float(random.randint(500, 4500))
    if persona == PersonaTypes.FAMILY:
        return 3500.0
    if persona == PersonaTypes.FRESH_GRADUATE:
        return 1500.0
    if persona == PersonaTypes.DEBT_SURVIVOR:
        return 1800.0