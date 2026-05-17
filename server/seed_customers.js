const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'zhong_you_erp',
    password: process.env.DB_PASSWORD || '#Imran008',
    port: process.env.DB_PORT || 5432
});

const customers = [
    ['Ha-Meem Group', 'Mr. Azad', '+8801711000001', 'info@hameem.com', 'Export'],
    ['Beximco Apparels', 'Mr. Salman', '+8801711000002', 'info@beximco.com', 'Export'],
    ['Dird Group', 'Mr. Faruk', '+8801711000003', 'contact@dird.com', 'Wholesale'],
    ['Pacific Jeans', 'Mr. Nasir', '+8801711000004', 'sales@pacificjeans.com', 'Export'],
    ['Mohammadi Group', 'Mrs. Rubana', '+8801711000005', 'info@mohammadi.com', 'Wholesale']
];

async function seed() {
    try {
        for (const c of customers) {
            await pool.query(
                'INSERT INTO customers (company_name, contact_person, phone, email, type) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
                c
            );
        }
        console.log('✅ Successfully added real Bangladeshi garment customers.');
    } catch (err) {
        console.error('❌ Error seeding customers:', err.message);
    } finally {
        await pool.end();
    }
}

seed();
