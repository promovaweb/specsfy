package feature_test

import (
	"testing"

	"example.com/specsfy-laravel-go/tests"
)

func TestWelcome(t *testing.T) {
	tests.New(t).Get("/").AssertOK()
}
