/**
 * routes/chat.js
 * PetPal AI Agent — Smart integrated chatbot
 * Integrates with Google Gemini API for intelligent, free NLP processing.
 * Also handles local SQLite DB insertions seamlessly via specific AI intent outputs.
 */
const express = require('express');
const router = express.Router();
const { bookingStmts, chatStmts, admissionStmts, adoptionStmts } = require('../db/database');

const C = { reset: '\x1b[0m', bold: '\x1b[1m', magenta: '\x1b[35m', cyan: '\x1b[36m' };

// ─── Free Google Gemini API (gemini-1.5-flash) ────────────────────
async function askGemini(message, history, userName, userEmail) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const systemPrompt = `You are PetPal, the smart AI assistant for GlobalPet animal welfare platform.
You are extremely helpful, concise, and professional. 

You MUST help the user book services, enroll in courses, and adopt pets seamlessly.
Whenever the user has provided enough information to complete an action, you MUST output a special COMMAND tag at the VERY END of your response.

1. Vet Consultation or Grooming Booking
- Requires: Owners name, email, pet name, date, time slot.
- Output tag when ready: \`BOOKING::[Service Name]|[Owner Name]|[Email]|[Pet Name]|[Date]|[Time]\`
- *Example Service Names: Vet Consultation, Premium Grooming*

2. Course Enrollment
- Requires: User name, email.
- Output tag when ready: \`COURSE::Comprehensive Pet Care Certification|[User Name]|[Email]\`

3. Pet Adoption
- Requires: Pet species (Dog/Cat), preferred age (Puppy, Adult, Any), user name, email.
- Output tag when ready: \`ADOPT::[Species]|[Age]|[User Name]|[Email]\`

If information is missing, cordially ask them for the missing details in your conversational reply.
NEVER output a COMMAND tag if details are missing. 
If no action is needed, just answer their questions about pet care, pets, or the website. Keep replies short (1-3 sentences) unless they ask for a detailed explanation. Use emojis playfully.`;

    const historyContext = history.length > 0
        ? `\n\n[RECENT CHAT CONTEXT]\n` + history.map(h => `${h.role.toUpperCase()}: ${h.content}`).join('\n')
        : '';

    const contents = [{
        role: 'user',
        parts: [{ text: systemPrompt + historyContext + `\n\n[USER CURRENT MESSAGE]\n${message}` }]
    }];

    try {
        const response = await fetch(url, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents, generationConfig: { temperature: 0.3 } })
        });

        if (response.ok) {
            const data = await response.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
        } else {
            console.error("Gemini API Error:", await response.text());
            return null;
        }
    } catch (e) {
        console.error("Gemini fetch error:", e);
        return null;
    }
}

// ─── Smart Local Knowledge Base (Fallback Action) ─────────────────────
const WEBSITE_KNOWLEDGE = [
    { pattern: /\b(hi|hello|hey|greet|howdy)\b/i, reply: "Hey there! 🐾 I am your smart PetPal assistant. I can answer questions or help you book services!" },
    { pattern: /\b(help\s+me\s+understand\s+what\s+this\s+website\s+is\s+about|about\s+website|what\s+is\s+this|mission)\b/i, reply: "GlobalPet is a comprehensive animal welfare platform! 🐶🐱\n\nOur mission is to provide premium vet care, grooming, boarding, obedience training, and seamlessly connect loving families with pets for adoption.\n\nYou can use me to book any service or adopt a pet!" },
    { pattern: /\b(about|website|what is|platform)\b/i, reply: "GlobalPet is a comprehensive animal welfare platform. Our mission is to provide premium vet care, grooming, boarding, obedience training, and seamlessly connect loving families with pets for adoption! 🐾" },
    { pattern: /\b(service|services|offer|do you do)\b/i, reply: "We offer top-tier Vet Consultations, Premium Grooming, Pet Boarding, Obedience Training, and Nutrition Planning. Need to book one right now?" },
    { pattern: /\bbook\b.*\b(vet|veterin)/i, reply: "Sure! I can book a **Vet Consultation** for you.\n\nTo automate this, simply reply in one line:\n`Book Vet for [Owner Name], [Email], [Pet Name], [Date], [Time]`" },
    { pattern: /\bbook\b.*\b(groom)/i, reply: "Happy to arrange **Premium Grooming**.\n\nTo automate this, simply reply in one line:\n`Book Grooming for [Owner Name], [Email], [Pet Name], [Date], [Time]`" },
    { pattern: /\b(course|enroll|class|training|certifi)/i, reply: "Our **Comprehensive Pet Care Course** educates you on best practices!\n\nTo enroll, reply with:\n`Enroll [Your Name], [Your Email], Pet Care Course`" },
    { pattern: /\ba?dopt/i, reply: "Looking to adopt? 🏠 Our shelter has vaccinated and microchipped pets waiting for you!\n\nReply with:\n`Adopt [Species], [Age], [Your Name], [Your Email]`" },
    { pattern: /\b(vaccin|vaccination)\b/i, reply: "Vaccinations are crucial! Core vaccines for dogs: Rabies, DHPP. Cats: Rabies, FVRCP. Always consult our vets for a tailored schedule." },
];

function localFallback(userMessage) {
    for (const rule of WEBSITE_KNOWLEDGE) { if (rule.pattern.test(userMessage)) return rule.reply; }
    return "I am your virtual assistant! 🐾 Ask me anything about the GlobalPet website, our services, or simply ask me to book an appointment.\n\n*(Type 'what is this website about' to test me!)*";
}

// ─── POST /api/chat ───────────────────────────────────────────────
router.post('/', async (req, res) => {
    try {
        const { message, sessionId, userEmail, userName, history = [] } = req.body;
        if (!message) return res.status(400).json({ reply: 'Empty message.' });

        const ts = new Date().toLocaleTimeString();
        console.log(`\n${C.bold}${C.magenta}[CHAT ${ts}]${C.reset} ${C.cyan}${userName || 'guest'}${C.reset}: ${message}`);
        chatStmts.insert.run(userEmail || null, 'user', message);

        let reply = await askGemini(message, history, userName, userEmail);

        if (!reply) {
            console.log(`⚠️ Gemini AI unavailable (rate limit or connection). Using local Knowledge Base.`);
            reply = localFallback(message);
        }

        let finalReply = reply;

        const bookingMatch = reply.match(/BOOKING::(.*)/);
        if (bookingMatch) {
            const parts = bookingMatch[1].split('|').map(p => p.trim());
            try {
                const booking = {
                    id: `BK-${Date.now()}`, service: parts[0] || 'Vet Consultation',
                    ownerName: parts[1] || userName || 'User', email: parts[2] || userEmail || 'chat@globalpet.com',
                    phone: 'N/A', petName: parts[3] || 'Pet', petType: 'Any',
                    date: parts[4] || new Date().toISOString().split('T')[0], timeSlot: parts[5] || '10:00 AM',
                    notes: 'Automated via Gemini AI'
                };
                bookingStmts.insert.run(booking);
                finalReply = reply.replace(bookingMatch[0], '') + `\n\n✅ **Success!** Your ${booking.service} is confirmed for ${booking.date} at ${booking.timeSlot} and officially entered into our systems. (ID: \`${booking.id}\`)`;
            } catch (e) { finalReply = reply.replace(bookingMatch[0], '') + "\n\n*(Attempted to save booking but encountered an internal database glitch. 🐾)*"; }
        }

        const courseMatch = reply.match(/COURSE::(.*)/);
        if (courseMatch) {
            const parts = courseMatch[1].split('|').map(p => p.trim());
            try {
                admissionStmts.insert.run({ courseName: parts[0] || 'Pet Care', userName: parts[1] || userName || 'User', email: parts[2] || userEmail || 'chat@globalpet.com' });
                finalReply = reply.replace(courseMatch[0], '') + `\n\n🎓 **Auto-Enrolled!** Your admission into **${parts[0]}** is locked in and saved to your profile!`;
            } catch (e) { finalReply = reply.replace(courseMatch[0], '') + "\n\n*(Failed to securely enroll in database.)*"; }
        }

        const adoptMatch = reply.match(/ADOPT::(.*)/);
        if (adoptMatch) {
            const parts = adoptMatch[1].split('|').map(p => p.trim());
            try {
                adoptionStmts.insert.run({ petSpecies: parts[0] || 'Dog', petAge: parts[1] || 'Any', userName: parts[2] || userName || 'User', email: parts[3] || userEmail || 'chat@globalpet.com' });
                finalReply = reply.replace(adoptMatch[0], '') + `\n\n🏡 **Application Submitted!** Your application for a ${parts[0]} is recorded. Our shelter manager will reach out shortly!`;
            } catch (e) { finalReply = reply.replace(adoptMatch[0], '') + "\n\n*(Failed to write adoption to DB.)*"; }
        }

        finalReply = finalReply.trim();

        console.log(`${C.bold}${C.magenta}[PetPal (Gemini Edge)]${C.reset} ${finalReply.slice(0, 80).replace(/\n/g, ' ')}...`);
        chatStmts.insert.run(userEmail || null, 'assistant', finalReply);

        res.json({ reply: finalReply });
    } catch (err) {
        console.error('Chat error:', err.message);
        res.status(500).json({ reply: "Connection established but my AI circuits got tangled! 🐾 Please try asking that again." });
    }
});

router.get('/logs', (req, res) => res.json({ count: chatStmts.findAll.all().length, logs: chatStmts.findAll.all() }));

module.exports = router;
