/**
 * db/database.js — SQLite Database Layer
 * Opens (or creates) petcare.db, viewable in DB Browser for SQLite.
 */
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'petcare.db');
const db = new Database(DB_PATH, { verbose: null });

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

// ─── Schema ─────────────────────────────────────────────────────
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        username    TEXT    NOT NULL UNIQUE,
        email       TEXT    NOT NULL UNIQUE,
        password    TEXT    NOT NULL,
        petName     TEXT,
        category    TEXT,
        mobile      TEXT,
        createdAt   TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
        id          TEXT    PRIMARY KEY,
        service     TEXT    NOT NULL,
        ownerName   TEXT    NOT NULL,
        email       TEXT    NOT NULL,
        phone       TEXT,
        petName     TEXT    NOT NULL,
        petType     TEXT,
        date        TEXT    NOT NULL,
        timeSlot    TEXT    NOT NULL,
        notes       TEXT,
        createdAt   TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_logs (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        userEmail   TEXT,
        role        TEXT    NOT NULL,
        message     TEXT    NOT NULL,
        createdAt   TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS course_admissions (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        email       TEXT    NOT NULL,
        userName    TEXT    NOT NULL,
        courseName  TEXT    NOT NULL,
        status      TEXT    DEFAULT 'enrolled',
        createdAt   TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS adoptions (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        email       TEXT    NOT NULL,
        userName    TEXT    NOT NULL,
        petSpecies  TEXT    NOT NULL,
        petAge      TEXT    NOT NULL,
        status      TEXT    DEFAULT 'pending',
        createdAt   TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pet_tracking (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        email       TEXT    NOT NULL,
        petName     TEXT    NOT NULL,
        lastLat     REAL,
        lastLng     REAL,
        battery     INTEGER,
        status      TEXT,
        updatedAt   TEXT    DEFAULT (datetime('now'))
    );
`);

// ─── Helpers ─────────────────────────────────────────────────────

// Users
const userStmts = {
    insert: db.prepare(`INSERT INTO users (username, email, password, petName, category, mobile)
                        VALUES (@username, @email, @password, @petName, @category, @mobile)`),
    findByEmail: db.prepare(`SELECT * FROM users WHERE email = ?`),
    findAll: db.prepare(`SELECT id, username, email, petName, category, mobile, createdAt FROM users`),
};

// Bookings
const bookingStmts = {
    insert: db.prepare(`INSERT INTO bookings (id, service, ownerName, email, phone, petName, petType, date, timeSlot, notes)
                        VALUES (@id, @service, @ownerName, @email, @phone, @petName, @petType, @date, @timeSlot, @notes)`),
    findAll: db.prepare(`SELECT * FROM bookings ORDER BY createdAt DESC`),
    findByEmail: db.prepare(`SELECT * FROM bookings WHERE email = ? ORDER BY createdAt DESC`),
};

// Chat logs
const chatStmts = {
    insert: db.prepare(`INSERT INTO chat_logs (userEmail, role, message) VALUES (?, ?, ?)`),
    findAll: db.prepare(`SELECT * FROM chat_logs ORDER BY createdAt DESC LIMIT 200`),
};

// Course Admissions
const admissionStmts = {
    insert: db.prepare(`INSERT INTO course_admissions (email, userName, courseName) VALUES (@email, @userName, @courseName)`),
    findAll: db.prepare(`SELECT * FROM course_admissions ORDER BY createdAt DESC`)
};

// Adoptions
const adoptionStmts = {
    insert: db.prepare(`INSERT INTO adoptions (email, userName, petSpecies, petAge) VALUES (@email, @userName, @petSpecies, @petAge)`),
    findAll: db.prepare(`SELECT * FROM adoptions ORDER BY createdAt DESC`)
};

module.exports = { db, userStmts, bookingStmts, chatStmts, admissionStmts, adoptionStmts, DB_PATH };
