package customers_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"example.com/specsfy-go-customers/internal/customers"
)

func newTestMux() *http.ServeMux {
	store := customers.NewMemoryStore()
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	mux := http.NewServeMux()
	customers.NewHandler(store, logger).Register(mux)
	return mux
}

func TestCustomersEndpoints(t *testing.T) {
	mux := newTestMux()

	t.Run("rejects unauthenticated request", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/customers", nil)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("validates payload and creates customer scoped by account", func(t *testing.T) {
		invalid := httptest.NewRequest(http.MethodPost, "/api/customers", bytes.NewBufferString(`{"name":"","email":"bad"}`))
		invalid = invalid.WithContext(customers.WithAccountID(invalid.Context(), 10))
		recInvalid := httptest.NewRecorder()
		mux.ServeHTTP(recInvalid, invalid)
		if recInvalid.Code != http.StatusUnprocessableEntity {
			t.Fatalf("expected 422, got %d", recInvalid.Code)
		}

		valid := httptest.NewRequest(http.MethodPost, "/api/customers", bytes.NewBufferString(`{"name":"Ada","email":"ADA@EXAMPLE.COM"}`))
		valid = valid.WithContext(customers.WithAccountID(valid.Context(), 10))
		recValid := httptest.NewRecorder()
		mux.ServeHTTP(recValid, valid)
		if recValid.Code != http.StatusCreated {
			t.Fatalf("expected 201, got %d", recValid.Code)
		}

		var created customers.Customer
		if err := json.NewDecoder(recValid.Body).Decode(&created); err != nil {
			t.Fatalf("decode failed: %v", err)
		}
		if created.Email != "ada@example.com" {
			t.Fatalf("expected normalized email, got %q", created.Email)
		}

		otherAccount := httptest.NewRequest(http.MethodGet, "/api/customers", nil)
		otherAccount = otherAccount.WithContext(customers.WithAccountID(otherAccount.Context(), 99))
		recOther := httptest.NewRecorder()
		mux.ServeHTTP(recOther, otherAccount)
		if recOther.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", recOther.Code)
		}

		var body struct {
			Customers []customers.Customer `json:"customers"`
		}
		if err := json.NewDecoder(recOther.Body).Decode(&body); err != nil {
			t.Fatalf("decode failed: %v", err)
		}
		if len(body.Customers) != 0 {
			t.Fatalf("expected isolated empty list for other account, got %d", len(body.Customers))
		}
	})
}
