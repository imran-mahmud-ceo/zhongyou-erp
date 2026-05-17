-- Drop existing tables to rebuild with RBAC architecture
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS monthly_reports CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS sales_orders CASCADE;
DROP TABLE IF EXISTS import_lcs CASCADE;
DROP TABLE IF EXISTS purchase_orders CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS suppliers CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS staff_users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ============================================
-- 1. ENTERPRISE RBAC STRUCTURE
-- ============================================

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE role_permissions (
    role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE staff_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- Will store bcrypt hash
    full_name VARCHAR(100),
    email VARCHAR(100),
    role_id INTEGER REFERENCES roles(id),
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    resource VARCHAR(100),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 2. ERP CORE MODULES
-- ============================================

-- Inventory moved below purchase_orders

CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    company_name VARCHAR(150),
    email VARCHAR(100),
    mobile VARCHAR(50),
    main_category VARCHAR(100),
    sub_category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Active'
);

CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(50),
    email VARCHAR(100),
    address TEXT,
    type VARCHAR(50) DEFAULT 'Wholesale',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 1. Purchase Orders (Strictly Buy Side)
CREATE TABLE purchase_orders (
    id SERIAL PRIMARY KEY,
    po_number VARCHAR(50) UNIQUE NOT NULL,
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    fabric_description TEXT,
    fabric_quality VARCHAR(100),
    gsm INTEGER,
    width VARCHAR(50),
    color VARCHAR(50),
    quantity DECIMAL(10,2),
    supplier_price DECIMAL(10,2),
    delivery_date DATE,
    created_by VARCHAR(50) NOT NULL,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'Locked'
);

-- 2. Inventory (Auto-generated Bridge)
CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    purchase_order_id INTEGER REFERENCES purchase_orders(id) ON DELETE SET NULL,
    fabric_description TEXT NOT NULL,
    fabric_quality VARCHAR(100),
    color VARCHAR(50),
    gsm INTEGER,
    width VARCHAR(50),
    buy_price DECIMAL(10,2),
    total_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    sold_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    available_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    stock_status VARCHAR(50) DEFAULT 'In Stock',
    defect_reason TEXT,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Import LCs (tied to creator)
CREATE TABLE import_lcs (
    id SERIAL PRIMARY KEY,
    lc_number VARCHAR(100) UNIQUE NOT NULL,
    supplier_name VARCHAR(150),
    lc_issue_date DATE,
    lc_expire_date DATE,
    lc_value DECIMAL(15,2),
    bank_name VARCHAR(150),
    created_by VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active'
);

-- 3. Sales Orders (Strictly Sell Side, Admin/Sales Controller only)
CREATE TABLE sales_orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    inventory_id INTEGER REFERENCES inventory(id) ON DELETE RESTRICT,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(150),
    quantity DECIMAL(10,2),
    buy_price DECIMAL(10,2),
    selling_price DECIMAL(10,2),
    sales_amount DECIMAL(15,2),
    net_profit DECIMAL(15,2),
    created_by VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Completed',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(50),
    amount DECIMAL(15,2),
    method VARCHAR(50),
    transaction_id VARCHAR(100),
    reference_type VARCHAR(50) DEFAULT 'sale',
    status VARCHAR(50) DEFAULT 'Completed',
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE monthly_reports (
    id SERIAL PRIMARY KEY,
    employee_username VARCHAR(50) NOT NULL,
    report_month VARCHAR(20) NOT NULL,
    total_sales DECIMAL(15,2) DEFAULT 0,
    total_expenses DECIMAL(15,2) DEFAULT 0,
    net_profit DECIMAL(15,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Submitted',
    admin_notes TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 3. SEEDING DEFAULT RBAC DATA
-- ============================================

INSERT INTO roles (id, name, description) VALUES 
(1, 'System Administrator', 'Full system access, max 3 accounts'),
(2, 'Employee', 'Access own records only, data isolation enforced'),
(3, 'Account Manager', 'Financial reporting, read-only system wide'),
(4, 'Inventory Manager', 'Manage stocks and rejected fabrics'),
(5, 'Customer', 'Fabric catalog browsing and booking requests');

-- Seed dummy hashed passwords (all set to 'admin123' / 'emp123' etc.)
-- Note: bcrypt hash for 'admin123' is $2a$10$wE9XjQGzM/wM8d5g.tU/hOe2Ie3G6I.6LhB1Z1z.H.J.x..
INSERT INTO staff_users (username, password, full_name, email, role_id) VALUES 
('admin', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Super Admin 1', 'admin@zhongyou.com', 1),
('employee1', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Senior Merchandiser', 'emp1@zhongyou.com', 2),
('employee2', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Junior Sales', 'emp2@zhongyou.com', 2),
('accounts1', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Chief Accountant', 'acc@zhongyou.com', 3),
('inventory1', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Warehouse Manager', 'inv@zhongyou.com', 4),
('customer1', '$2b$10$jTBht.8Pp61NUsp/kE5OP.o05Hg3w7pIruz4PMWtwb/5RNeJlA4jm', 'Apex Garments', 'buyer@apex.com', 5);

-- Seed basic suppliers, customers, and inventory for testing
INSERT INTO suppliers (name, company_name, email, main_category) VALUES 
('David Chen', 'Shanghai Textiles', 'david@shanghaitex.com', 'Woven Fabrics'),
('Sarah Lee', 'Guangzhou Knitwear', 'sarah@gzknit.com', 'Knits');

INSERT INTO customers (company_name, contact_person, type) VALUES 
('Apex Garments Ltd.', 'Mr. Rahim', 'Wholesale'),
('Blue Textiles', 'Ms. Fatima', 'Export');

INSERT INTO inventory (fabric_description, fabric_quality, color, total_quantity, available_quantity, buy_price) VALUES 
('Premium Cotton Twill', '100% Cotton', 'Navy Blue', 5000, 5000, 2.10),
('Silk Touch Poplin', 'Silk Blend', 'White', 3000, 3000, 2.50);
