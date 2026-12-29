-- +goose Up
CREATE TABLE customers (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (account_id, email)
);

-- +goose Down
DROP TABLE customers;
