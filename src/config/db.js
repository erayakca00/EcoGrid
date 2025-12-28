const { Pool } = require('pg');
require('dotenv').config();

console.log('--- DB CONFIG DEBUG ---');
console.log('User:', process.env.DB_USER);
console.log('Database:', process.env.DB_NAME);
console.log('Password exists?:', process.env.DB_PASSWORD ? 'Yes' : 'No');
console.log('-----------------------');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ FATAL ERROR: Could not connect to database.', err.stack);
  } else {
    console.log('✅ Connected to PostgreSQL successfully!');
    release();
  }
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};