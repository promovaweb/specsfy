package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/db"

	"app/database/factories"
	"app/models"
	"app/tests"
)

// tests.New includes laraveltest.RefreshDatabase: each test runs on a
// numbered copy of the database and rolls back. Without it the test writes
// to DATABASE_URL, and `specsfy gate database` answers PENDING.

func TestCustomerListRendersTheMockupProps(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	client.Create(factories.Customer, func(c *models.Customer) { c.Name = "Ana Lima" })

	client.ActingAs(&user).Get("/customers").
		AssertOK().
		AssertInertia("customers/index").
		AssertProp("customers.0.name", "Ana Lima").
		AssertProp("filters.status", "all").
		AssertProp("filters.search", "")
}

func TestCustomerStoreValidatesAndRedirects(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).Post("/customers", url.Values{"name": {""}, "email": {"nope"}}).
		AssertInvalid("name")

	client.ActingAs(&user).Post("/customers", url.Values{
		"name":    {"Diana Prado"},
		"email":   {"diana@example.com"},
		"company": {"Umbrella"},
		"status":  {"active"},
	}).AssertRedirect("/customers")

	client.AssertDatabaseHas("customers", db.Values{"email": "diana@example.com"})
}

func TestGuestsAreSentToTheLogin(t *testing.T) {
	client := tests.New(t)

	client.Get("/customers").AssertRedirect("/login")
}
