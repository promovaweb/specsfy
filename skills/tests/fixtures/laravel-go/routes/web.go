package routes

import (
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func Web(route *routing.Router, _ *config.Config) {
	route.Get("/", func(*web.Request) *web.Response {
		return web.Text("Welcome")
	})
}
