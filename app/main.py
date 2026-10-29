from fastapi import FastAPI
from app.routers.account import router as account_router
from app.routers.auth import router as auth_router
from contextlib import asynccontextmanager
from app.core.database import init_db
from app.models.account import AccountTable


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/")
def health_check():
    return {"status": "okay"}


app.include_router(account_router, prefix="/user")
app.include_router(auth_router)
