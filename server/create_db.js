require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres', // Connect to default DB
    password: process.env.DB_PASSWORD || '#Imran008',
    port: process.env.DB_PORT || 5432,
});

async function createDatabase() {
    try {
        await client.connect();
        console.log('Connected to default postgres database.');
        
        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'zhong_you_erp'");
        if (res.rowCount === 0) {
            console.log('Database zhong_you_erp does not exist. Creating...');
            await client.query('CREATE DATABASE zhong_you_erp');
            console.log('Database created successfully.');
        } else {
            console.log('Database already exists.');
        }
    } catch (err) {
        console.error('Error creating database:', err.message);
    } finally {
        await client.end();
    }
}

createDatabase();
