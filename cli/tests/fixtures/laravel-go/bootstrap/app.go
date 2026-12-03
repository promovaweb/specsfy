package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"

	"example.com/specsfy-laravel-go/database/migrations"
	"example.com/specsfy-laravel-go/routes"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes:     laravel.Routes{Web: routes.Web},
		Drivers:    []db.Driver{sqlite.Driver},
		Migrations: migrations.All,
	}
}
