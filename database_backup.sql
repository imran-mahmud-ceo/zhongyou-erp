-- ZhongYou Textile ERP - Complete Database Setup Script (V3 - Final)
-- Run this file in pgAdmin or via psql on your new laptop:
-- psql -U postgres -d zhong_you_erp -f database_backup.sql

-- 1. DROP EXISTING TABLES
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS import_lcs CASCADE;
DROP TABLE IF EXISTS sales_orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS suppliers CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS staff_users CASCADE;

-- 2. CREATE TABLES

CREATE TABLE staff_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(100) NOT NULL
);

CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    fabric_type VARCHAR(255) NOT NULL,
    color VARCHAR(100) NOT NULL,
    gsm INTEGER DEFAULT 0,
    width VARCHAR(50) DEFAULT 'N/A',
    quantity NUMERIC NOT NULL
);

CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) DEFAULT 'China',
    contact_person VARCHAR(100),
    phone VARCHAR(50),
    email VARCHAR(100)
);

CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(50),
    email VARCHAR(100),
    type VARCHAR(50) DEFAULT 'Wholesale'
);

CREATE TABLE sales_orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    fabric_type VARCHAR(255) NOT NULL,
    quantity NUMERIC NOT NULL,
    amount NUMERIC NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    order_date DATE DEFAULT CURRENT_DATE,
    trx_id VARCHAR(255)
);

CREATE TABLE import_lcs (
    id SERIAL PRIMARY KEY,
    supplier_name VARCHAR(255) NOT NULL,
    lc_number VARCHAR(100) NOT NULL,
    bank_name VARCHAR(255),
    open_date DATE,
    expiry_date DATE,
    amount_usd NUMERIC NOT NULL,
    status VARCHAR(50) DEFAULT 'Opened',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(255) NOT NULL,
    amount NUMERIC NOT NULL,
    method VARCHAR(50) NOT NULL,
    transaction_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Success',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 3. INSERT DEMO DATA (SEED)

INSERT INTO staff_users (username, password, role) VALUES 
('admin', 'admin123', 'System Administrator'),
('purchase', 'pass123', 'Purchase Manager'),
('sales', 'pass123', 'Sales Manager'),
('inventory', 'pass123', 'Inventory Manager'),
('finance', 'pass123', 'Finance Officer')
ON CONFLICT (username) DO NOTHING;

INSERT INTO inventory (fabric_type, color, gsm, width, quantity) VALUES
('Cotton Twill', 'Navy Blue', 280, '58"', 5000),
('Poly Blend', 'Matte Silver', 200, '60"', 3500),
('Denim', 'Classic Blue', 320, '58"', 12000);

INSERT INTO suppliers (name, contact_person, phone, email) VALUES
('Hangzhou Textiles Ltd.', 'Wei Chen', '+86-10-1234-5678', 'wei@hztextiles.cn'),
('Guangzhou Weave Co.', 'Li Wei', '+86-20-8765-4321', 'sales@gzweave.cn');

INSERT INTO customers (company_name, contact_person, phone, email, type) VALUES
('Apex Garments Ltd.', 'Rahim Uddin', '+8801711223344', 'rahim@apex.bd', 'Export'),
('Rising Textile Mills', 'Abdul Ali', '+8801911223344', 'abdul@rising.bd', 'Wholesale');

INSERT INTO sales_orders (customer_id, fabric_type, quantity, amount, status, order_date) VALUES
(1, 'Cotton Twill', 1200, 144000, 'Delivered', '2024-07-01'),
(2, 'Poly Blend', 800, 72000, 'Processing', '2024-07-05');

INSERT INTO import_lcs (supplier_name, lc_number, bank_name, open_date, expiry_date, amount_usd, status) VALUES
('Guangzhou Weave Co.', 'LC-CHN-2024-001', 'City Bank Ltd.', '2024-05-01', '2024-06-15', 45000, 'Opened');
