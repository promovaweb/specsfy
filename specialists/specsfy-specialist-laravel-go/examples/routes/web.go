package routes

import (
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/customers"
)

// Web registers the paths of `mockup/routes.json` (`GET /customers` and the
// `POST /customers` action), now answered by the server.
func Web(route *routing.Router, cfg *config.Config) {
	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Resource("customers", routing.Resource{
			Index: customers.Index,
			Store: customers.Store,
		})
	})
}
