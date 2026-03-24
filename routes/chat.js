/**
 * routes/chat.js
 * AI Chatbot — uses Anthropic Claude API if CLAUDE_API_KEY is set in .env,
 * otherwise falls back to a smart rule-based pet-care assistant.
 */
const express = require('express');
const router = express.Router();
const { bookingStmts, chatStmts } = require('../db/database');

const C = { reset: '\x1b[0m', bold: '\x1b[1m', magenta: '\x1b[35m', cyan: '\x1b[36m' };

// ─── Claude API helper ────────────────────────────────────────────
async function askClaude(messages) {
    const apiKey = process.env.CLAUDE_API_KEY;
    if (!apiKey) return null; // No key — use rule-based fallback

    try {
        const fetch = (...args) => import('node-fetch').then(m => m.default(...args));
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
                model: 'claude-haiku-20240307',
                max_tokens: 400,
                system: `You are PetPal, a friendly AI assistant for the GlobalPet animal welfare platform.
You help users with: pet care advice, booking appointments (vet, grooming, boarding, training, nutrition, emergency),
finding pets for adoption, pet safety tips, and general pet health questions.
When a user wants to book an appointment, extract the service, their name, email, pet name, date, and time.
Reply with: BOOKING_REQUEST::service|ownerName|email|petName|petType|date|timeSlot
Otherwise give a warm, concise, helpful answer in 2-3 sentences.`,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
            }),
        });
        if (!response.ok) return null;
        const data = await response.json();
        return data.content?.[0]?.text || null;
    } catch {
        return null;
    }
}

// ─── Rule-based fallback ──────────────────────────────────────────
const RULES = [
    { pattern: /\b(hi|hello|hey|greet|howdy)\b/i, reply: "Hey there! 🐾 I'm PetPal, your GlobalPet assistant. I can help you book appointments, answer pet care questions, find adoption info, or guide you through our services. What can I do for you?" },
    { pattern: /\bbook\b.*\b(vet|veterin)/i, reply: "Sure! I can book a **Vet Consultation** for you. Please share:\n1. Your full name\n2. Email\n3. Your pet's name & type\n4. Preferred date (YYYY-MM-DD)\n5. Preferred time (e.g., 10:00 AM)" },
    { pattern: /\bbook\b.*\b(groom)/i, reply: "Happy to arrange **Premium Grooming** 🐕 Please share: your name, email, pet name, preferred date, and time slot." },
    { pattern: /\bbook\b.*\b(board|daycare|boarding)/i, reply: "I can schedule **Pet Boarding** for you. Please share: your name, email, pet name, date range, and any special care instructions." },
    { pattern: /\bbook\b.*\b(train)/i, reply: "Let's get your pet into **Obedience Training**! Please share: your name, email, pet name & breed, preferred start date, and time." },
    { pattern: /\bbook\b.*\b(nutrit)/i, reply: "Great choice! A **Nutrition Planning** session will get your pet on the right diet. Share: your name, email, pet name, species, and any existing health conditions." },
    { pattern: /\bbook\b.*\b(emerg)/i, reply: "🚨 For **Emergency Care**, please call our 24/7 hotline: **+91-800-PET-HELP**. I'm also booking your slot right now — please share your name, email, and pet's name." },
    { pattern: /\badopt/i, reply: "Adoption is beautiful! 🏠 Our shelter has dogs, cats, rabbits, and birds all vaccinated and microchipped. Head to the **Adoption** tab or tell me your preferences (species, age, energy level) and I'll suggest matches!" },
    { pattern: /\b(vaccin|vaccination)/i, reply: "Vaccinations are crucial! Core vaccines for dogs: Rabies, DHPP, Bordetella. For cats: Rabies, FVRCP. Always consult your vet for a tailored schedule. Want to **book a vet appointment**?" },
    { pattern: /\b(food|diet|eat|feed|nutrition)/i, reply: "A balanced diet is key to a healthy pet! Dogs thrive on high-protein kibble with no fillers. Cats need taurine-rich food. Avoid: grapes, onions, chocolate, xylitol. Want a **Nutrition Planning** session?" },
    { pattern: /\b(toxic|poison|danger|hazard)/i, reply: "⚠️ Common pet hazards: **toxic plants** (lilies, aloe), foods (chocolate, grapes, onions, xylitol), and chemicals (antifreeze). Visit our **Insights Hub → Toxic Plant Finder** for a full list." },
    { pattern: /\b(tick|flea|parasite|worm)/i, reply: "Parasites are a serious concern! Monthly preventatives (e.g., NexGard, Bravecto) work well. Check for ticks after outdoor walks. If you suspect an infestation, book a **Vet Consultation** immediately." },
    { pattern: /\b(track|gps|lost|location)/i, reply: "Our **Live Tracker** tab uses your device's GPS to show your pet's location on a real-time map. Make sure your pet has a microchip and RFID collar for best results!" },
    { pattern: /\b(symptom|sick|ill|vomit|diarrhea|pain|limp)/i, reply: "If your pet is showing symptoms, don't wait. Use our **Insights Hub → Symptom Checker** for a quick triage, or **book an Emergency Vet** appointment right now. What symptoms are you seeing?" },
    { pattern: /\b(price|cost|fee|how much)/i, reply: "Our service rates: Vet Consultation from ₹500, Grooming from ₹800, Boarding ₹1,200/night, Training packages from ₹3,000. All include certified professionals and follow-up care." },
    { pattern: /\b(thank|thanks|thx)/i, reply: "You're very welcome! 🐾 Is there anything else I can help you with? Whether it's booking, pet care advice, or adoption — I'm here!" },
    { pattern: /\b(bye|goodbye|exit|close)/i, reply: "Take care! Remember, your pet's wellbeing is our mission. 🐾 Come back anytime — PetPal is always here!" },
];

const BOOKING_COLLECT = {};

function ruleBasedResponse(userMessage, sessionId, userEmail) {
    const msg = userMessage.toLowerCase().trim();

    // Check if we're collecting booking details for this session
    if (BOOKING_COLLECT[sessionId]) {
        const parts = userMessage.split(/[\n,]+/).map(p => p.trim()).filter(Boolean);
        const bc = BOOKING_COLLECT[sessionId];
        if (parts.length >= 5) {
            try {
                const booking = {
                    id: `BK-${Date.now()}`,
                    service: bc.service,
                    ownerName: parts[0],
                    email: parts[1] || userEmail || 'chat@globalpet.com',
                    phone: 'N/A',
                    petName: parts[2],
                    petType: parts[3] || 'Mixed',
                    date: parts[4] || new Date().toISOString().split('T')[0],
                    timeSlot: parts[5] || '10:00 AM',
                    notes: 'Booked via PetPal chatbot',
                };
                bookingStmts.insert.run(booking);
                delete BOOKING_COLLECT[sessionId];
                return `✅ **Booked!** Your **${booking.service}** appointment is confirmed for **${booking.date}** at **${booking.timeSlot}**.\n\nBooking ID: \`${booking.id}\`\n\nEnjoy the service! Is there anything else I can help with?`;
            } catch (e) {
                delete BOOKING_COLLECT[sessionId];
                return "I had trouble saving that. Please try booking through the **Services** page or provide the details again.";
            }
        } else {
            return `Thanks! I need a few more details. Please send them in one message, one per line:\n1. Full name\n2. Email\n3. Pet's name\n4. Pet type (Dog/Cat/etc.)\n5. Date (YYYY-MM-DD)\n6. Time (e.g., 10:00 AM)`;
        }
    }

    // Match rules
    for (const rule of RULES) {
        if (rule.pattern.test(userMessage)) {
            // Set up booking collection if needed
            const services = { vet: 'Vet Consultation', groom: 'Premium Grooming', board: 'Pet Boarding', train: 'Obedience Training', nutrit: 'Nutrition Planning', emerg: 'Emergency Care' };
            for (const [key, svc] of Object.entries(services)) {
                if (new RegExp(key, 'i').test(userMessage) && /book/i.test(userMessage)) {
                    BOOKING_COLLECT[sessionId] = { service: svc };
                    break;
                }
            }
            return rule.reply;
        }
    }

    return "I'm here to help with all things pet-related! 🐾 You can ask me about:\n• **Booking** (vet, grooming, boarding, training)\n• **Pet health** & symptoms\n• **Toxic foods/plants**\n• **Adoption** queries\n• **Tracking** your pet\n\nWhat would you like to know?";
}

// ─── POST /api/chat ───────────────────────────────────────────────
router.post('/', async (req, res) => {
    try {
        const { message, sessionId, userEmail, history = [] } = req.body;
        if (!message) return res.status(400).json({ reply: 'Empty message.' });

        const ts = new Date().toLocaleTimeString();
        console.log(`\n${C.bold}${C.magenta}[CHAT ${ts}]${C.reset} ${C.cyan}${userEmail || 'guest'}${C.reset}: ${message}`);

        // Save user message
        chatStmts.insert.run(userEmail || null, 'user', message);

        let reply = null;

        // Try Claude first
        if (process.env.CLAUDE_API_KEY) {
            const msgs = [...history, { role: 'user', content: message }];
            reply = await askClaude(msgs);

            // Parse Claude booking intent
            if (reply && reply.startsWith('BOOKING_REQUEST::')) {
                const parts = reply.replace('BOOKING_REQUEST::', '').split('|');
                try {
                    const booking = {
                        id: `BK-${Date.now()}`,
                        service: parts[0] || 'Vet Consultation',
                        ownerName: parts[1] || 'Chat User',
                        email: parts[2] || userEmail || 'chat@globalpet.com',
                        phone: 'N/A',
                        petName: parts[3] || 'Unknown',
                        petType: parts[4] || 'Mixed',
                        date: parts[5] || new Date().toISOString().split('T')[0],
                        timeSlot: parts[6] || '10:00 AM',
                        notes: 'Booked via PetPal AI chatbot',
                    };
                    bookingStmts.insert.run(booking);
                    reply = `✅ **Booking confirmed!** Your **${booking.service}** is scheduled for **${booking.date}** at **${booking.timeSlot}**.\n\nBooking ID: \`${booking.id}\``;
                } catch { reply = null; }
            }
        }

        // Fallback if Claude unavailable
        if (!reply) {
            reply = ruleBasedResponse(message, sessionId || 'default', userEmail);
        }

        console.log(`${C.bold}${C.magenta}[PetPal]${C.reset} ${reply.slice(0, 80)}...`);
        chatStmts.insert.run(userEmail || null, 'assistant', reply);

        res.json({ reply });
    } catch (err) {
        console.error('Chat error:', err.message);
        res.status(500).json({ reply: "Sorry, I'm having a moment. Please try again! 🐾" });
    }
});

// GET /api/chat/logs — admin view
router.get('/logs', (req, res) => {
    const logs = chatStmts.findAll.all();
    res.json({ count: logs.length, logs });
});

module.exports = router;
