package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_widgets_table", Run: createWidgetsTable},
}
