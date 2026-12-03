package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createWidgetsTable(ctx context.Context) error {
	return schema.Create(ctx, "widgets", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
	})
}
