from django.contrib.auth.decorators import login_required
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.http import HttpRequest, HttpResponse
from django.shortcuts import get_object_or_404, redirect
from inertia import render as inertia_render

from apps.customers.models import Customer


@login_required
def customer_index(request: HttpRequest) -> HttpResponse:
    tenant_id = getattr(request.user, "tenant_id", "")
    customers = [
        {"id": str(item.id), "name": item.name, "email": item.email}
        for item in Customer.objects.filter(tenant_id=tenant_id).only("id", "name", "email")
    ]
    return inertia_render(request, "customers/index", props={"customers": customers})


@login_required
def customer_create(request: HttpRequest) -> HttpResponse:
    tenant_id = getattr(request.user, "tenant_id", "")
    name = (request.POST.get("name") or "").strip()
    email = (request.POST.get("email") or "").strip().lower()

    errors: dict[str, str] = {}
    if len(name) < 2:
        errors["name"] = "Name must have at least 2 characters."
    try:
        validate_email(email)
    except ValidationError:
        errors["email"] = "Enter a valid email address."

    if errors:
        return inertia_render(
            request,
            "customers/index",
            props={"errors": errors},
            status=422,
        )

    with transaction.atomic():
        Customer.objects.create(tenant_id=tenant_id, name=name, email=email)

    return redirect("/customers", permanent=False)


@login_required
def customer_detail(request: HttpRequest, customer_id: str) -> HttpResponse:
    tenant_id = getattr(request.user, "tenant_id", "")
    customer = get_object_or_404(Customer, id=customer_id, tenant_id=tenant_id)
    return inertia_render(
        request,
        "customers/show",
        props={
            "customer": {
                "id": str(customer.id),
                "name": customer.name,
                "email": customer.email,
            }
        },
    )
