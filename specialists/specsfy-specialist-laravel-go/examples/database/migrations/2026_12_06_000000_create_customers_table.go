package migrations

import (
	"context"

	"go.laravel.com/schema"
)

// createCustomersTable creates the table of the Customers resource.
// Register it in database/migrations/migrations.go:
//
//	{Name: "2026_12_06_000000_create_customers_table", Run: createCustomersTable},
func createCustomersTable(ctx context.Context) error {
	return schema.Create(ctx, "customers", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("email").Unique()
		table.String("company")
		table.String("status").Default("active").Index()
		table.Timestamps()
	})
}
