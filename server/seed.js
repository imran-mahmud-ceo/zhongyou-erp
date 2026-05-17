require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user:     process.env.DB_USER     || 'postgres',
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'zhong_you_erp',
  password: process.env.DB_PASSWORD || '#Imran008',
  port:     process.env.DB_PORT     || 5432,
});

async function seed() {
  try {
    // Create table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS staff_users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(100) NOT NULL
      )
    `);

    // Upsert default users
    const users = [
      { username: 'admin',     password: 'admin123',   role: 'System Administrator' },
      { username: 'purchase',  password: 'pass123',    role: 'Purchase Manager'      },
      { username: 'sales',     password: 'pass123',    role: 'Sales Manager'         },
      { username: 'inventory', password: 'pass123',    role: 'Inventory Manager'     },
      { username: 'finance',   password: 'pass123',    role: 'Finance Officer'       },
    ];

    for (const u of users) {
      await pool.query(
        `INSERT INTO staff_users (username, password, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO UPDATE SET password = $2, role = $3`,
        [u.username, u.password, u.role]
      );
      console.log(`✅ Seeded user: ${u.username} (${u.role})`);
    }

    console.log('\n🎉 Database seeded successfully!');
    console.log('   Login with: admin / admin123\n');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
