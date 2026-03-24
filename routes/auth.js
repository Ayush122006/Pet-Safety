const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { userStmts } = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// ─── Register ─────────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
    try {
        const { username, email, password, petName, category, mobile } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Username, email, and password are required.' });
        }

        const existing = userStmts.findByEmail.get(email);
        if (existing) return res.status(400).json({ message: 'User already exists with this email.' });

        const hashed = await bcrypt.hash(password, 10);
        const info = userStmts.insert.run({
            username, email, password: hashed,
            petName: petName || null,
            category: category || null,
            mobile: mobile || null
        });

        const token = jwt.sign({ id: info.lastInsertRowid }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ token, user: { username, email } });
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE')) {
            return res.status(400).json({ message: 'Username or email already taken.' });
        }
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

// ─── Login ────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = userStmts.findByEmail.get(email);
        if (!user) return res.status(400).json({ message: 'No account found with that email.' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Incorrect password.' });

        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { username: user.username, email: user.email } });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

// ─── List all users (admin debug) ─────────────────────────────────
router.get('/users', (req, res) => {
    const users = userStmts.findAll.all();
    res.json({ count: users.length, users });
});

module.exports = router;
