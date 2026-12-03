package tests

import (
	"testing"

	"go.laravel.com/laraveltest"

	"example.com/specsfy-laravel-go/bootstrap"
)

func New(t testing.TB) *laraveltest.Client {
	return laraveltest.New(t, bootstrap.Options(),
		laraveltest.Env(map[string]string{"DATABASE_URL": "sqlite::memory:"}),
		laraveltest.RefreshDatabase,
	)
}
