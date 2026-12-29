CREATE TABLE customers (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uniq_customers_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX idx_customers_tenant_id ON customers (tenant_id);
