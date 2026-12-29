import pytest
from django.urls import reverse

from apps.customers.models import Customer


@pytest.mark.django_db
def test_customers_require_login_and_isolate_tenants(client, django_user_model) -> None:
    unauth = client.get(reverse("customers:index"))
    assert unauth.status_code == 302

    user_a = django_user_model.objects.create_user(username="ada", password="secret")
    user_a.tenant_id = "tenant-a"
    user_a.save()

    other = Customer.objects.create(
        tenant_id="tenant-b",
        name="Grace Hopper",
        email="grace@example.com",
    )

    client.force_login(user_a)
    forbidden = client.get(reverse("customers:detail", args=[str(other.id)]))
    assert forbidden.status_code == 404

    created = client.post(
        reverse("customers:create"),
        data={"name": "Ada Lovelace", "email": "ADA@EXAMPLE.COM"},
    )
    assert created.status_code == 302
    assert Customer.objects.filter(
        tenant_id="tenant-a",
        email="ada@example.com",
    ).exists()
