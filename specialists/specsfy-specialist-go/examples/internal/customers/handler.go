package customers

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"sync"
)

var (
	ErrNotFound = errors.New("customer not found")
	ErrConflict = errors.New("customer email already exists")
)

type Customer struct {
	ID        int64  `json:"id"`
	AccountID int64  `json:"-"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	Status    string `json:"status"`
}

type CreateInput struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

type Store interface {
	ListByAccount(ctx context.Context, accountID int64) ([]Customer, error)
	Create(ctx context.Context, accountID int64, name, email string) (Customer, error)
}

type MemoryStore struct {
	mu    sync.RWMutex
	seq   int64
	items []Customer
}

func NewMemoryStore() *MemoryStore {
	return &MemoryStore{items: make([]Customer, 0)}
}

func (s *MemoryStore) ListByAccount(ctx context.Context, accountID int64) ([]Customer, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	s.mu.RLock()
	defer s.mu.RUnlock()

	result := make([]Customer, 0)
	for _, item := range s.items {
		if item.AccountID == accountID {
			result = append(result, item)
		}
	}
	return result, nil
}

func (s *MemoryStore) Create(ctx context.Context, accountID int64, name, email string) (Customer, error) {
	if err := ctx.Err(); err != nil {
		return Customer{}, err
	}
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, item := range s.items {
		if item.AccountID == accountID && item.Email == email {
			return Customer{}, ErrConflict
		}
	}
	s.seq++
	customer := Customer{
		ID:        s.seq,
		AccountID: accountID,
		Name:      name,
		Email:     email,
		Status:    "active",
	}
	s.items = append(s.items, customer)
	return customer, nil
}

type contextKey string

const accountIDKey contextKey = "account_id"

func WithAccountID(ctx context.Context, accountID int64) context.Context {
	return context.WithValue(ctx, accountIDKey, accountID)
}

func AccountIDFromContext(ctx context.Context) (int64, bool) {
	id, ok := ctx.Value(accountIDKey).(int64)
	return id, ok && id > 0
}

type Handler struct {
	store  Store
	logger *slog.Logger
}

func NewHandler(store Store, logger *slog.Logger) *Handler {
	return &Handler{store: store, logger: logger}
}

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/customers", h.List)
	mux.HandleFunc("POST /api/customers", h.Create)
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	accountID, ok := AccountIDFromContext(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	items, err := h.store.ListByAccount(r.Context(), accountID)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "list customers failed", "err", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"customers": items})
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	accountID, ok := AccountIDFromContext(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	var input CreateInput
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json payload"})
		return
	}

	fields := make(map[string]string)
	name := strings.TrimSpace(input.Name)
	email := strings.ToLower(strings.TrimSpace(input.Email))
	if name == "" {
		fields["name"] = "required"
	}
	if !strings.Contains(email, "@") {
		fields["email"] = "must be a valid email"
	}
	if len(fields) > 0 {
		writeJSON(w, http.StatusUnprocessableEntity, map[string]any{
			"error":  "validation failed",
			"fields": fields,
		})
		return
	}

	customer, err := h.store.Create(r.Context(), accountID, name, email)
	if err != nil {
		if errors.Is(err, ErrConflict) {
			writeJSON(w, http.StatusConflict, map[string]string{"error": "email already exists"})
			return
		}
		h.logger.ErrorContext(r.Context(), "create customer failed", "err", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
		return
	}

	writeJSON(w, http.StatusCreated, customer)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
