const express = require('express');
const router = express.Router();
const { bookingStmts } = require('../db/database');

const C = {
    reset: '\x1b[0m', bold: '\x1b[1m',
    green: '\x1b[32m', cyan: '\x1b[36m', yellow: '\x1b[33m',
};

function logBooking(b) {
    const ts = new Date().toLocaleTimeString();
    console.log(`\n${C.bold}${C.green}╔══════════════════════════════════════╗${C.reset}`);
    console.log(`${C.bold}${C.green}║   📅  NEW BOOKING SAVED (SQLite)     ║${C.reset}`);
    console.log(`${C.bold}${C.green}╚══════════════════════════════════════╝${C.reset}`);
    console.log(`  ${C.cyan}Service   :${C.reset} ${C.bold}${b.service}${C.reset}`);
    console.log(`  ${C.cyan}Owner     :${C.reset} ${b.ownerName}`);
    console.log(`  ${C.cyan}Email     :${C.reset} ${b.email}`);
    console.log(`  ${C.cyan}Phone     :${C.reset} ${b.phone || 'N/A'}`);
    console.log(`  ${C.cyan}Pet       :${C.reset} ${b.petName} (${b.petType || 'N/A'})`);
    console.log(`  ${C.cyan}Date      :${C.reset} ${b.date}  @  ${b.timeSlot}`);
    if (b.notes) console.log(`  ${C.cyan}Notes     :${C.reset} ${b.notes}`);
    console.log(`  ${C.yellow}Booking ID:${C.reset} ${b.id}`);
    console.log(`  ${C.yellow}Saved At  :${C.reset} ${ts}`);
    const all = bookingStmts.findAll.all();
    console.log(`  ${C.yellow}DB Total  :${C.reset} ${all.length} booking(s) in petcare.db\n`);
}

// POST /api/bookings
router.post('/', (req, res) => {
    try {
        const { service, ownerName, email, phone, petName, petType, date, timeSlot, notes } = req.body;
        if (!service || !ownerName || !email || !petName || !date || !timeSlot) {
            return res.status(400).json({ message: 'Missing required booking fields.' });
        }

        const booking = {
            id: `BK-${Date.now()}`,
            service, ownerName, email,
            phone: phone || 'N/A',
            petName, petType: petType || 'Mixed',
            date, timeSlot,
            notes: notes || '',
        };

        bookingStmts.insert.run(booking);
        logBooking(booking);

        res.status(201).json({
            success: true,
            message: `Your ${service} appointment is confirmed for ${date} at ${timeSlot}!`,
            booking,
        });
    } catch (err) {
        console.error('Booking error:', err.message);
        res.status(500).json({ message: 'Could not save booking', error: err.message });
    }
});

// GET /api/bookings — list all
router.get('/', (req, res) => {
    const bookings = bookingStmts.findAll.all();
    res.json({ count: bookings.length, bookings });
});

module.exports = router;
