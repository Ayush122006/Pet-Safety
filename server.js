require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { DB_PATH } = require('./db/database'); // Initialises SQLite on startup

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Colour helpers ───────────────────────────────────────────────
const C = {
    reset: '\x1b[0m', bold: '\x1b[1m',
    green: '\x1b[32m', cyan: '\x1b[36m',
    yellow: '\x1b[33m', red: '\x1b[31m',
};

// ─── Request Logger ───────────────────────────────────────────────
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const ms = Date.now() - start;
        const s = res.statusCode;
        if (req.path.startsWith('/api')) {
            const col = s < 300 ? C.green : s < 400 ? C.cyan : C.red;
            console.log(`  ${C.bold}${col}[${s}]${C.reset}  ${C.cyan}${req.method}${C.reset}  ${req.path}  ${C.yellow}${ms}ms${C.reset}`);
        }
    });
    next();
});

// ─── Middleware ───────────────────────────────────────────────────
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Auth Event Logger ────────────────────────────────────────────
app.use('/api/auth', (req, res, next) => {
    const action = req.path === '/signup' ? 'SIGNUP' : req.path === '/login' ? 'LOGIN' : req.path;
    const origJson = res.json.bind(res);
    res.json = function (body) {
        if (res.statusCode < 400 && body?.user) {
            const ts = new Date().toLocaleTimeString();
            console.log(`\n${C.bold}\x1b[34m╔══════════════════════════════════════╗${C.reset}`);
            console.log(`${C.bold}\x1b[34m║   🔐  AUTH EVENT: ${action.padEnd(18)}║${C.reset}`);
            console.log(`${C.bold}\x1b[34m╚══════════════════════════════════════╝${C.reset}`);
            console.log(`  ${C.cyan}Username  :${C.reset} ${body.user.username}`);
            console.log(`  ${C.cyan}Email     :${C.reset} ${body.user.email}`);
            console.log(`  ${C.cyan}Saved to  :${C.reset} petcare.db → users table`);
            console.log(`  ${C.yellow}Time      :${C.reset} ${ts}\n`);
        }
        return origJson(body);
    };
    next();
});

// ─── Routes ───────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/admissions', require('./routes/admissions'));
app.use('/api/adoptions', require('./routes/adoptions'));

// Show DB summary
app.get('/api/health', (req, res) => {
    const { userStmts, bookingStmts, DB_PATH: dbp } = require('./db/database');
    const users = userStmts.findAll.all();
    const bookings = bookingStmts.findAll.all();
    res.json({
        status: 'GlobalPet Operational',
        database: { type: 'SQLite', path: dbp, users: users.length, bookings: bookings.length },
        timestamp: new Date(),
    });
});

// Show all data (admin)
app.get('/api/data', (req, res) => {
    const { userStmts, bookingStmts, chatStmts, admissionStmts, adoptionStmts } = require('./db/database');
    const users = userStmts.findAll.all();
    const bookings = bookingStmts.findAll.all();
    const chats = chatStmts.findAll.all();
    const admissions = admissionStmts.findAll.all();
    const adoptions = adoptionStmts.findAll.all();
    console.log(`\n${C.bold}${C.cyan}📊 DATABASE SNAPSHOT REQUESTED${C.reset}`);
    console.log(`  Users: ${users.length} | Bookings: ${bookings.length} | Chats: ${chats.length} | Ed: ${admissions.length} | Adpt: ${adoptions.length}\n`);
    res.json({ users, bookings, chats, admissions, adoptions });
});

// ─── SPA Fallback ─────────────────────────────────────────────────
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start ────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n${C.bold}${C.green}╔══════════════════════════════════════╗${C.reset}`);
    console.log(`${C.bold}${C.green}║  🐾  GlobalPet Server Started        ║${C.reset}`);
    console.log(`${C.bold}${C.green}╚══════════════════════════════════════╝${C.reset}`);
    console.log(`  ${C.cyan}URL      :${C.reset} http://localhost:${PORT}`);
    console.log(`  ${C.cyan}Database :${C.reset} SQLite → petcare.db`);
    console.log(`  ${C.cyan}DB Path  :${C.reset} ${DB_PATH}`);
    console.log(`  ${C.cyan}AI Chat  :${C.reset} ${process.env.CLAUDE_API_KEY ? 'Claude AI (claude-haiku)' : 'Rule-based PetPal AI'}`);
    console.log(`  ${C.yellow}Tip      :${C.reset} Open petcare.db in DB Browser for SQLite\n`);
});
