const express = require('express');
const router = express.Router();
const { adoptionStmts } = require('../db/database');

const C = { reset: '\x1b[0m', cyan: '\x1b[36m', yellow: '\x1b[33m', green: '\x1b[32m', bold: '\x1b[1m' };

router.post('/', (req, res) => {
    try {
        const { email, userName, petSpecies, petAge } = req.body;

        if (!email || !userName || !petSpecies || !petAge) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        adoptionStmts.insert.run({ email, userName, petSpecies, petAge });

        const ts = new Date().toLocaleTimeString();
        console.log(`\n${C.bold}${C.green}🏡 ADOPTION APPLICATION FILED${C.reset}`);
        console.log(`  ${C.cyan}User      :${C.reset} ${userName} (${email})`);
        console.log(`  ${C.cyan}Pet Pref  :${C.reset} ${petSpecies} (${petAge})`);
        console.log(`  ${C.cyan}Saved to  :${C.reset} petcare.db → adoptions`);
        console.log(`  ${C.yellow}Time      :${C.reset} ${ts}\n`);

        res.json({ success: true, message: 'Application submitted', application: { email, petSpecies } });
    } catch (err) {
        console.error('Adoption application error:', err);
        res.status(500).json({ error: 'Failed to process adoption application' });
    }
});

router.get('/', (req, res) => {
    try {
        const adoptions = adoptionStmts.findAll.all();
        res.json(adoptions);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch adoptions' });
    }
});

module.exports = router;
