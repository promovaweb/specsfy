from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.schemas.customer import CustomerCreate, CustomerRead

router = APIRouter(prefix="/api/customers", tags=["customers"])


class CustomerStore:
    def __init__(self) -> None:
        self._items: list[dict[str, str]] = []

    def list_by_tenant(self, tenant_id: str) -> list[CustomerRead]:
        return [
            CustomerRead(id=item["id"], name=item["name"], email=item["email"])
            for item in self._items
            if item["tenant_id"] == tenant_id
        ]

    def create(self, tenant_id: str, payload: CustomerCreate) -> CustomerRead:
        record = {
            "id": str(uuid4()),
            "tenant_id": tenant_id,
            "name": payload.name.strip(),
            "email": payload.email.lower(),
        }
        self._items.append(record)
        return CustomerRead(id=record["id"], name=record["name"], email=record["email"])

    def find_one(self, tenant_id: str, customer_id: str) -> CustomerRead | None:
        for item in self._items:
            if item["id"] == customer_id and item["tenant_id"] == tenant_id:
                return CustomerRead(id=item["id"], name=item["name"], email=item["email"])
        return None


_default_store = CustomerStore()


def get_store() -> CustomerStore:
    return _default_store


def get_tenant_id(x_tenant_id: Annotated[str | None, Header()] = None) -> str:
    if not x_tenant_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return x_tenant_id


StoreDep = Annotated[CustomerStore, Depends(get_store)]
TenantDep = Annotated[str, Depends(get_tenant_id)]


@router.get("", response_model=list[CustomerRead], operation_id="listCustomers")
async def list_customers(store: StoreDep, tenant_id: TenantDep) -> list[CustomerRead]:
    return store.list_by_tenant(tenant_id)


@router.post(
    "",
    response_model=CustomerRead,
    status_code=status.HTTP_201_CREATED,
    operation_id="createCustomer",
)
async def create_customer(
    payload: CustomerCreate,
    store: StoreDep,
    tenant_id: TenantDep,
) -> CustomerRead:
    return store.create(tenant_id, payload)


@router.get("/{customer_id}", response_model=CustomerRead, operation_id="getCustomer")
async def get_customer(
    customer_id: str,
    store: StoreDep,
    tenant_id: TenantDep,
) -> CustomerRead:
    customer = store.find_one(tenant_id, customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found",
        )
    return customer
