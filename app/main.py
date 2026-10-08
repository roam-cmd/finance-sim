from fastapi import FastAPI
from app.routers.account import router as account_router

app = FastAPI()


@app.get("/")
def health_check():
    return {"status": "okay"}


app.include_router(account_router, prefix="/user")
