const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. Get User Dashboard Data
router.get('/dashboard/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        // 1. Get User Info
        const userRes = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
        
        // 2. Get Recent Production (Raw Data for Demo - Last 20 readings)
        const chartRes = await db.query(`
            SELECT timestamp as date, value_kwh as total 
            FROM meter_readings 
            WHERE asset_id IN (SELECT id FROM assets WHERE user_id = $1)
            ORDER BY timestamp DESC LIMIT 20
        `, [userId]);

        // Reverse for left-to-right display
        const chartData = chartRes.rows.reverse();

        // 3. SEND ONLY ONE RESPONSE
        return res.json({
            user: userRes.rows[0],
            chartData: chartData
        });

    } catch (err) {
        // Use 'return' to ensure we stop execution after sending an error
        if (!res.headersSent) {
            return res.status(500).json({ error: err.message });
        }
    }
});

// 2. Get Trade History for a User
router.get('/trades/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const result = await db.query(
            'SELECT * FROM trades WHERE seller_id = $1 OR buyer_id = $1 ORDER BY timestamp DESC',
            [userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Create a Mock User (Helper for testing)
router.post('/init-user', async (req, res) => {
    try {
        let user = await db.query("SELECT * FROM users WHERE full_name = 'Demo Prosumer' LIMIT 1");
        
        if (user.rows.length === 0) {
            // Only create if they don't exist
            await db.query("INSERT INTO users (full_name, role, wallet_balance) VALUES ('Neighbor Bob', 'PROSUMER', 5000.00)");
            const newUser = await db.query("INSERT INTO users (full_name, role, wallet_balance) VALUES ('Demo Prosumer', 'PROSUMER', 100.00) RETURNING *");
            await db.query("INSERT INTO assets (user_id, type, capacity_kw) VALUES ($1, 'SOLAR', 5.5)", [newUser.rows[0].id]);
            user = newUser;
        }

        res.json({ user: user.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Aktif tarifeleri getir (Dashboard'daki fiyat bilgi kartı için)
router.get('/tariffs', async (req, res) => {
    const result = await db.query('SELECT * FROM active_tariffs_view');
    res.json(result.rows);
});

// src/routes/api.js

// Günlük üretim verilerini çeken endpoint
router.get('/production/daily', async (req, res) => {
    try {
        const query = `
            SELECT 
                v.asset_id, 
                v.total_kwh, 
                v.production_date,
                a.type as asset_type,
                u.full_name as owner
            FROM daily_production_view v
            JOIN assets a ON v.asset_id = a.id
            JOIN users u ON a.user_id = u.id
            ORDER BY v.production_date DESC`;
            
        const result = await db.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error("Daily Production API Hatası:", err);
        res.status(500).json({ error: "Veri tabanı hatası: " + err.message });
    }
});


router.get('/wallets/history', async (req, res) => {
    try {
        const query = `
            SELECT 
                u.full_name, 
                v.amount, 
                v.type, 
                v.timestamp 
            FROM wallet_history v
            JOIN users u ON v.user_id = u.id
            ORDER BY v.timestamp DESC`;
            
        const result = await db.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error("Wallet History Error:", err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;