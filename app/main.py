from fastapi.responses import JSONResponse
from fastapi import Request, FastAPI
from app.routers.account import router as account_router
from app.routers.auth import router as auth_router
from app.routers.wallet import router as wallet_router
from contextlib import asynccontextmanager
from app.core.database import init_db
from app.core.exception import AppError


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/")
def health_check():
    return {"status": "okay"}


@app.exception_handler(AppError)
def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


app.include_router(account_router, prefix="/user")
app.include_router(auth_router)
app.include_router(wallet_router, prefix="/wallet")
