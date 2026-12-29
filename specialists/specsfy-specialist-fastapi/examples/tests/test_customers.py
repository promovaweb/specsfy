import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.routers.customers import CustomerStore, get_store


@pytest.mark.anyio
async def test_customers_crud_and_tenant_isolation() -> None:
    store = CustomerStore()
    app.dependency_overrides[get_store] = lambda: store
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            unauth = await client.get("/api/customers")
            assert unauth.status_code == 401

            invalid = await client.post(
                "/api/customers",
                headers={"X-Tenant-Id": "tenant-a"},
                json={"name": "A", "email": "not-an-email", "extra": True},
            )
            assert invalid.status_code == 422

            created = await client.post(
                "/api/customers",
                headers={"X-Tenant-Id": "tenant-a"},
                json={"name": "Ada Lovelace", "email": "ADA@EXAMPLE.COM"},
            )
            assert created.status_code == 201
            customer_id = created.json()["id"]

            other_tenant = await client.get(
                f"/api/customers/{customer_id}",
                headers={"X-Tenant-Id": "tenant-b"},
            )
            assert other_tenant.status_code == 404
    finally:
        app.dependency_overrides.clear()
