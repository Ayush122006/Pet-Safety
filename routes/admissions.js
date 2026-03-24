const express = require('express');
const router = express.Router();
const { admissionStmts } = require('../db/database');

const C = { reset: '\x1b[0m', cyan: '\x1b[36m', yellow: '\x1b[33m', green: '\x1b[32m', bold: '\x1b[1m' };

router.post('/', (req, res) => {
    try {
        const { email, userName, courseName } = req.body;

        if (!email || !userName || !courseName) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        admissionStmts.insert.run({ email, userName, courseName });

        const ts = new Date().toLocaleTimeString();
        console.log(`\n${C.bold}${C.green}🎓 COURSE ADMISSION ENROLLED${C.reset}`);
        console.log(`  ${C.cyan}User      :${C.reset} ${userName} (${email})`);
        console.log(`  ${C.cyan}Course    :${C.reset} ${courseName}`);
        console.log(`  ${C.cyan}Saved to  :${C.reset} petcare.db → course_admissions`);
        console.log(`  ${C.yellow}Time      :${C.reset} ${ts}\n`);

        res.json({ success: true, message: 'Enrollment successful', enrollment: { email, courseName } });
    } catch (err) {
        console.error('Course admission error:', err);
        res.status(500).json({ error: 'Failed to process enrollment' });
    }
});

router.get('/', (req, res) => {
    try {
        const admissions = admissionStmts.findAll.all();
        res.json(admissions);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch admissions' });
    }
});

module.exports = router;
