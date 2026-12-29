from fastapi import FastAPI

from app.routers.customers import router as customers_router

app = FastAPI(title="Specsfy Customers API")
app.include_router(customers_router)


@app.get("/healthz")
async def healthz() -> dict[str, str]:
    return {"status": "ok"}
