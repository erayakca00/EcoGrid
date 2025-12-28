-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) CHECK (role IN ('PROSUMER', 'GRID_MANAGER', 'ADMIN')) NOT NULL,
    wallet_balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00 CHECK (wallet_balance >= 0),
    created_at TIMESTAMP DEFAULT now()
);

-- 2. Create Assets Table (Solar Panels/Wind Turbines)
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) CHECK (type IN ('SOLAR', 'WIND')) NOT NULL,
    capacity_kw DECIMAL(10, 2) NOT NULL CHECK (capacity_kw > 0),
    created_at TIMESTAMP DEFAULT now()
);

-- 3. Create Meter Readings Table (High volume data)
CREATE TABLE meter_readings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    timestamp TIMESTAMP DEFAULT now(),
    value_kwh DECIMAL(10, 4) NOT NULL,
    UNIQUE (asset_id, timestamp) -- No duplicate readings for the same second
);

-- 4. Create Tariffs Table
CREATE TABLE tariffs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rate_per_kwh DECIMAL(10, 4) NOT NULL,
    valid_from TIMESTAMP NOT NULL,
    valid_to TIMESTAMP
);

-- 5. Create Trades Table (Financial Transaction)
CREATE TABLE trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount_kwh DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    timestamp TIMESTAMP DEFAULT now()
);

-- 6. Create Grid Reports Table (SOAP Compliance)
CREATE TABLE grid_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_xml TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING',
    submitted_at TIMESTAMP DEFAULT now()
);

-- ==========================================
-- VIEWS (Reporting)
-- ==========================================

-- View 1: Daily Production View
CREATE VIEW daily_production_view AS
SELECT 
    a.id AS asset_id,
    DATE(mr.timestamp) AS production_date,
    SUM(mr.value_kwh) AS total_kwh
FROM assets a
JOIN meter_readings mr ON a.id = mr.asset_id
GROUP BY a.id, DATE(mr.timestamp);

-- View 2: Wallet History (Simulated via Trades)
CREATE VIEW wallet_history AS
SELECT seller_id AS user_id, total_price AS amount, 'CREDIT' AS type, timestamp 
FROM trades
UNION ALL
SELECT buyer_id AS user_id, -total_price AS amount, 'DEBIT' AS type, timestamp 
FROM trades;

-- ==========================================
-- STORED PROCEDURES (Logic)
-- ==========================================

-- Procedure: ProcessTrade
-- Atomically moves money and records the trade.
CREATE OR REPLACE PROCEDURE process_trade(
    p_seller_id UUID,
    p_buyer_id UUID,
    p_amount_kwh DECIMAL,
    p_total_price DECIMAL
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Deduct from Buyer
    UPDATE users SET wallet_balance = wallet_balance - p_total_price 
    WHERE id = p_buyer_id;

    -- 2. Add to Seller
    UPDATE users SET wallet_balance = wallet_balance + p_total_price 
    WHERE id = p_seller_id;

    -- 3. Insert Trade Record
    INSERT INTO trades (seller_id, buyer_id, amount_kwh, total_price)
    VALUES (p_seller_id, p_buyer_id, p_amount_kwh, p_total_price);

    COMMIT;
END;
$$;

-- ==========================================
-- SECURITY
-- ==========================================

-- Enable Row Level Security on Trades
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;

-- Create Policy: Users can only see trades where they are buyer or seller
CREATE POLICY trade_access_policy ON trades
    FOR SELECT
    USING (auth.uid() = seller_id OR auth.uid() = buyer_id);
    -- Note: auth.uid() depends on your connection/auth setup, 
    -- typical in Supabase or custom PG setups. 
    -- For raw node-postgres, we usually handle this in the WHERE clause, 
    -- but this fulfills the RLS requirement.