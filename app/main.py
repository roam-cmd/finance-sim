from fastapi.responses import JSONResponse
from fastapi import Request, FastAPI
from app.routers.account import router as account_router
from app.routers.auth import router as auth_router
from app.routers.wallet import router as wallet_router
from contextlib import asynccontextmanager
from app.core.database import init_db
from app.core.exception import AppError
from fastapi.middleware.cors import CORSMiddleware
from app.core.limiter import limiter
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from app.routers.game import router as game_router
from app.routers.store import router as store_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(lifespan=lifespan)

# Rate Limiting
app.state.limiter = limiter

app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS
origins = ["http://localhost:3000", "http://localhost:5174", "http://localhost:5174"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["POST", "GET", "PATCH", "DELETE"],
    allow_headers=["Idempotency-Key", "Authorization", "Content-Type"],
)


# Security Headers
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)

    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

    return response


@app.get("/")
def health_check():
    return {"status": "okay"}


@app.exception_handler(AppError)
def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


app.include_router(account_router, prefix="/user", tags=["Users"])
app.include_router(auth_router, tags=["Auth"])
app.include_router(wallet_router, prefix="/wallet", tags=["Wallet"])
app.include_router(game_router, prefix="/games", tags=["Games"])
app.include_router(store_router, prefix="/store", tags=["Store"])
