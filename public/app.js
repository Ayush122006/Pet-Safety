// --- State Management ---
let currentState = {
    view: 'home',
    user: JSON.parse(localStorage.getItem('user')),
    token: localStorage.getItem('token'),
    pets: [
        { id: 1, name: 'Buddy', type: 'Dog', lat: 19.0760, lon: 72.8777, status: 'Safe' },
        { id: 2, name: 'Luna', type: 'Cat', lat: 19.0800, lon: 72.8800, status: 'Active' }
    ],
    services: [
        { title: 'Grooming', icon: 'fas fa-cut', desc: 'Premium style' },
        { title: 'Veterinary', icon: 'fas fa-stethoscope', desc: 'Expert medical' },
        { title: 'Training', icon: 'fas fa-graduation-cap', desc: 'Smart behavior' },
        { title: 'Adoption', icon: 'fas fa-home', desc: 'Find family' }
    ]
};

let map = null;
let markers = {};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initViewSwitching();
    checkAuth();
    if (currentState.token) {
        fetchProfile();
    }
});

async function fetchProfile() {
    // Simulated fetch - in real app would use token
    currentState.user = { username: 'Premium User', email: 'user@example.com' };
    checkAuth();
}

function initViewSwitching() {
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetView = btn.getAttribute('data-view');
            switchView(targetView);
        });
    });
}

function switchView(viewId) {
    // Update Nav UI
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-view') === viewId) btn.classList.add('active');
    });

    // Update View UI
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(`view-${viewId}`).classList.add('active');

    // Update Title
    const titles = {
        home: 'Dashboard Overview',
        tracker: 'Live Pet Monitoring',
        services: 'Professional Amenities',
        course: 'Educational Programs',
        insights: 'Insights & Care Hub',
        adoption: 'Adoption Center',
        community: 'Global Community Feed'
    };
    document.getElementById('view-title').innerText = titles[viewId];

    // Specialized Logic
    if (viewId === 'tracker') initMap();
    if (viewId === 'services') populateServices();
    if (viewId === 'community') populateCommunity();
    if (viewId === 'adoption') populateAdoption();
    if (viewId === 'insights') resetInsights();
}

function populateCommunity() {
    const section = document.getElementById('view-community');
    section.innerHTML = `
        <div class="community-feed card">
            <h2>Global Community Feed</h2>
            <div class="feed-list">
                <div class="feed-item">
                    <img src="https://ui-avatars.com/api/?name=Alex&background=random" alt="User">
                    <div class="feed-content">
                        <strong>Alex P.</strong>
                        <p>Just registered my dog Buddy for the tracking scheme! Feel much safer now. 🐾</p>
                        <span class="feed-time">2m ago</span>
                    </div>
                </div>
                <div class="feed-item">
                    <img src="https://ui-avatars.com/api/?name=Sarah&background=random" alt="User">
                    <div class="feed-content">
                        <strong>Sarah M.</strong>
                        <p>The latest vaccination drive in Worli was very well organized. Kudos! 💉</p>
                        <span class="feed-time">15m ago</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function populateServices() {
    const grid = document.querySelector('.services-grid');
    grid.innerHTML = currentState.services.map(s => `
        <div class="service-card">
            <i class="${s.icon}"></i>
            <h3>${s.title}</h3>
            <p>${s.desc}</p>
            <button class="btn btn-outline" style="margin-top: 15px; width: 100%;">Book Now</button>
        </div>
    `).join('');
}

// --- Map & Tracking ---
function initMap() {
    if (map) return;

    // Explicit Location Request
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }

    // Modal or button for location access can be added here
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            setupMap(latitude, longitude);
        },
        (error) => {
            console.warn("Location access denied. Using default coordinates.");
            setupMap(19.0760, 72.8777);
        }
    );
}

function setupMap(lat, lon) {
    map = L.map('map', { zoomControl: false }).setView([lat, lon], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

    updateMapMarkers();
    startLiveSimulation();

    // Add user marker
    L.marker([lat, lon]).addTo(map).bindPopup("Your Current Location").openPopup();
}

function updateMapMarkers() {
    currentState.pets.forEach(pet => {
        if (markers[pet.id]) {
            markers[pet.id].setLatLng([pet.lat, pet.lon]);
        } else {
            const marker = L.circleMarker([pet.lat, pet.lon], {
                radius: 10,
                color: pet.status === 'Safe' ? '#10b981' : '#f59e0b',
                fillColor: pet.status === 'Safe' ? '#10b981' : '#f59e0b',
                fillOpacity: 0.6
            }).addTo(map).bindPopup(`<strong>${pet.name}</strong> (${pet.type})<br>Status: ${pet.status}`);
            markers[pet.id] = marker;
        }
    });
}

function startLiveSimulation() {
    setInterval(() => {
        currentState.pets = currentState.pets.map(pet => ({
            ...pet,
            lat: pet.lat + (Math.random() - 0.5) * 0.001,
            lon: pet.lon + (Math.random() - 0.5) * 0.001
        }));
        updateMapMarkers();
        updatePetListUI();
    }, 3000);
}

function updatePetListUI() {
    const list = document.getElementById('pet-list-tracking');
    if (!list) return;
    list.innerHTML = currentState.pets.map(pet => `
        <div class="pet-status-item">
            <div class="pet-info-mini">
                <strong>${pet.name}</strong>
                <span>${pet.status}</span>
            </div>
            <div class="pulse-indicator ${pet.status.toLowerCase()}"></div>
        </div>
    `).join('');
}

// --- Auth Handling ---
function showAuth(type) {
    const container = document.getElementById('auth-form-container');
    const isLogin = type === 'login';

    container.innerHTML = `
        <h2 style="margin-bottom: 20px;">${isLogin ? 'Welcome Back' : 'Join GlobalPet'}</h2>
        <form onsubmit="handleAuthSubmit(event, '${type}')">
            ${!isLogin ? '<input type="text" id="auth-username" placeholder="Username" required class="auth-input">' : ''}
            <input type="email" id="auth-email" placeholder="Email Address" required class="auth-input">
            <input type="password" id="auth-password" placeholder="Password" required class="auth-input">
            ${!isLogin ? '<input type="text" id="auth-petname" placeholder="Pet Name" class="auth-input">' : ''}
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px;">
                ${isLogin ? 'Sign In' : 'Create Account'}
            </button>
        </form>
        <p style="margin-top: 20px; font-size: 0.85rem; text-align: center; color: var(--text-muted);">
            ${isLogin ? "Don't have an account?" : "Already have an account?"} 
            <a href="#" onclick="showAuth('${isLogin ? 'signup' : 'login'}')" style="color: var(--primary);">
                ${isLogin ? 'Sign Up' : 'Login'}
            </a>
        </p>
    `;

    document.getElementById('auth-modal').classList.remove('hidden');
}

function hideAuth() {
    document.getElementById('auth-modal').classList.add('hidden');
}

// --- New Auth UI Logic ---
let authMode = 'login';

function toggleAuthMode(e) {
    if (e) e.preventDefault();
    authMode = authMode === 'login' ? 'signup' : 'login';

    document.getElementById('auth-title').innerText = authMode === 'login' ? 'Sign In' : 'Join GlobalPet';
    document.getElementById('auth-toggle-msg').innerHTML = authMode === 'login'
        ? 'Not a member? <a href="#" onclick="toggleAuthMode(event)">Click here to join.</a>'
        : 'Already a member? <a href="#" onclick="toggleAuthMode(event)">Click here to sign in.</a>';

    document.getElementById('auth-submit-btn').innerText = authMode === 'login' ? 'Sign In' : 'Create Account';
    document.getElementById('signup-fields').style.display = authMode === 'signup' ? 'block' : 'none';
}

async function handleLandingAuth(e) {
    e.preventDefault();
    const email = document.getElementById('landing-email').value;
    const password = document.getElementById('landing-password').value;
    const username = document.getElementById('landing-username')?.value;

    const type = authMode;
    const endpoint = type === 'login' ? '/api/auth/login' : '/api/auth/signup';

    const data = { email, password };
    if (type === 'signup') data.username = username;

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await res.json();

        if (res.ok) {
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            currentState.token = result.token;
            currentState.user = result.user;
            checkAuth();
        } else {
            alert(result.message || 'Authentication failed');
        }
    } catch (err) {
        console.error(err);
        alert('Connection error. Is the server running?');
    }
}

function checkAuth() {
    const landing = document.getElementById('landing-page');
    const mainApp = document.getElementById('main-app');

    if (currentState.token) {
        landing.classList.add('hidden');
        mainApp.classList.remove('hidden');
        if (currentState.user) {
            const username = currentState.user.username;
            document.getElementById('user-name').innerText = username;
            document.getElementById('welcome-msg').innerText = `Welcome back, ${username}!`;
            document.querySelector('#user-profile img').src = `https://ui-avatars.com/api/?name=${username}&background=6366f1&color=fff`;
        }
    } else {
        landing.classList.remove('hidden');
        mainApp.classList.add('hidden');
    }
}

function populateAdoption() {
    const list = document.getElementById('adoptable-pets-list');
    const pets = [
        { name: 'Max', breed: 'Labrador', age: '2y', species: 'Dog', img: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=100&q=80' },
        { name: 'Bella', breed: 'Siamese', age: '1y', species: 'Cat', img: 'https://images.unsplash.com/photo-1513245535761-06642de99369?auto=format&fit=crop&w=100&q=80' }
    ];
    list.innerHTML = pets.map(p => `
        <div class="pet-result-card">
            <img src="${p.img}" alt="${p.name}">
            <div class="result-info">
                <strong>${p.name}</strong>
                <span>${p.breed} • ${p.age}</span>
            </div>
            <button class="btn btn-outline btn-sm" onclick="adoptPet('${p.name}', '${p.species}', '${p.age}')">Adopt</button>
        </div>
    `).join('');
}

async function enrollCourse(courseName) {
    if (!currentState.user) return alert('Please log in first to enroll in courses.');
    try {
        const res = await fetch('/api/admissions', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: currentState.user.email, userName: currentState.user.username, courseName })
        });
        if (res.ok) alert(`Successfully enrolled in ${courseName}! Status saved to database.`);
        else alert('Enrollment failed. Please try again.');
    } catch (err) { console.error(err); alert('Connection error.'); }
}

async function adoptPet(petName, species, age) {
    if (!currentState.user) return alert('Please log in first to apply for adoption.');
    try {
        const res = await fetch('/api/adoptions', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: currentState.user.email, userName: currentState.user.username, petSpecies: species, petAge: age })
        });
        if (res.ok) alert(`Adoption application for ${petName} submitted successfully! Saved to database.`);
        else alert('Application failed. Please try again.');
    } catch (err) { console.error(err); alert('Connection error.'); }
}

function resetInsights() {
    document.querySelector('.insights-categories').classList.remove('hidden');
    document.getElementById('insight-content').classList.add('hidden');
}

function loadInsightCategory(cat) {
    const content = document.getElementById('insight-content');
    const categories = document.querySelector('.insights-categories');
    categories.classList.add('hidden');
    content.classList.remove('hidden');

    const data = {
        health: {
            title: 'Health & Wellness',
            items: [
                { name: 'Symptom Checker', desc: 'Identify potential issues based on signs.', type: 'tool', toolId: 'symptoms' },
                { name: 'Toxic Plant Finder', desc: 'Is that plant safe for your pet?', type: 'tool', toolId: 'toxic' },
                { name: 'First Aid Guide', desc: 'Immediate steps for emergencies.', type: 'article' }
            ]
        },
        behavior: { title: 'Behavior & Training', items: [{ name: 'Rescue Anxiety', desc: 'Tips for new rescues.' }, { name: 'Barking Control', desc: 'Positive training.' }] },
        breeds: { title: 'Breed Explorer', items: [{ name: 'Golden Retriever', desc: 'Friendly and active.' }, { name: 'Siamese Cat', desc: 'Vocal and social.' }] },
        insurance: { title: 'Insurance & Costs', items: [{ name: 'Coverage Comparison', desc: 'Find the best plan.' }, { name: 'Cost Calculator', desc: 'Estimate annual expenses.' }] }
    };

    const selected = data[cat];
    content.innerHTML = `
        <button class="btn btn-outline" onclick="resetInsights()" style="margin-bottom: 20px;"><i class="fas fa-arrow-left"></i> Back</button>
        <h2>${selected.title}</h2>
        <div class="insight-list" style="margin-top: 20px;">
            ${selected.items.map(item => `
                <div class="insight-item card">
                    <h4>${item.name}</h4>
                    <p>${item.desc || 'Read veterinarian-approved guidance on this topic.'}</p>
                    <button class="btn btn-link" onclick="${item.type === 'tool' ? `openSafetyTool('${item.toolId}')` : `alert('Accessing Article...')`}" style="padding: 0; color: var(--primary);">
                        ${item.type === 'tool' ? 'Open Tool' : 'Read More'} →
                    </button>
                </div>
            `).join('')}
        </div>
    `;
}

function openSafetyTool(id) {
    const content = document.getElementById('insight-content');
    if (id === 'toxic') {
        content.innerHTML = `
            <button class="btn btn-outline" onclick="loadInsightCategory('health')" style="margin-bottom: 20px;"><i class="fas fa-arrow-left"></i> Back to Health</button>
            <h2>Toxic Plant Finder</h2>
            <div class="search-bar-container" style="margin-top: 20px;">
                <input type="text" placeholder="Search plant name (e.g. Lilly, Aloe)..." class="auth-input">
            </div>
            <div class="safety-grid" style="margin-top: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div class="card" style="border-left: 5px solid var(--red-alert);">
                    <strong>Lilly</strong>
                    <p style="font-size: 0.85rem;">Highly Toxic to Cats.</p>
                </div>
                <div class="card" style="border-left: 5px solid var(--red-alert);">
                    <strong>Aloe Vera</strong>
                    <p style="font-size: 0.85rem;">Moderate toxicity.</p>
                </div>
            </div>
        `;
    } else if (id === 'symptoms') {
        content.innerHTML = `
            <button class="btn btn-outline" onclick="loadInsightCategory('health')" style="margin-bottom: 20px;"><i class="fas fa-arrow-left"></i> Back to Health</button>
            <h2>Symptom Checker</h2>
            <p style="margin: 15px 0;">Select observed symptoms for immediate guidance.</p>
            <div class="symptom-tags" style="display: flex; flex-wrap: wrap; gap: 10px;">
                <button class="status-badge" style="cursor: pointer;">Lethargy</button>
                <button class="status-badge" style="cursor: pointer;">Vomiting</button>
                <button class="status-badge" style="cursor: pointer;">Loss of Appetite</button>
            </div>
            <div class="card" style="margin-top: 20px; background: var(--safety-bg);">
                <p><strong>Note:</strong> This tool is for guidance only. Please consult a vet for emergencies.</p>
            </div>
        `;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentState.token = null;
    currentState.user = null;
    checkAuth();
    switchView('home');
}

// ─── BOOKING MODAL ───────────────────────────────────────────────

let _selectedSlot = null;
let _currentService = null;

function openBooking(serviceName) {
    _currentService = serviceName;
    _selectedSlot = null;

    // Reset form & success screen
    document.getElementById('booking-form').classList.remove('hidden');
    document.getElementById('booking-success').classList.add('hidden');
    document.getElementById('booking-form').reset();
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));

    // Pre-fill user details if logged in
    if (currentState.user) {
        const nameField = document.getElementById('b-owner');
        const emailField = document.getElementById('b-email');
        if (nameField && currentState.user.username) nameField.value = currentState.user.username;
        if (emailField && currentState.user.email) emailField.value = currentState.user.email;
    }

    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('b-date').min = today;

    // Update service label
    document.getElementById('booking-service-label').textContent = serviceName;

    // Reset button state
    const btn = document.getElementById('booking-submit-btn');
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Confirm Appointment';

    // Show modal
    document.getElementById('booking-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function selectSlot(el) {
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
    el.classList.add('selected');
    _selectedSlot = el.textContent.trim();
}

function closeBooking() {
    document.getElementById('booking-modal').classList.add('hidden');
    document.body.style.overflow = '';
}

function closeBookingOnOverlay(e) {
    if (e.target === document.getElementById('booking-modal')) closeBooking();
}

async function submitBooking(e) {
    e.preventDefault();

    if (!_selectedSlot) {
        alert('Please select a preferred time slot.');
        return;
    }

    const payload = {
        service: _currentService,
        ownerName: document.getElementById('b-owner').value.trim(),
        email: document.getElementById('b-email').value.trim(),
        phone: document.getElementById('b-phone').value.trim(),
        petName: document.getElementById('b-petname').value.trim(),
        petType: document.getElementById('b-pettype').value,
        date: document.getElementById('b-date').value,
        timeSlot: _selectedSlot,
        notes: document.getElementById('b-notes').value.trim(),
    };

    // Button loading state
    const btn = document.getElementById('booking-submit-btn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Booking...';

    try {
        const res = await fetch('/api/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        const data = await res.json();

        if (res.ok) {
            // Show success screen
            document.getElementById('booking-form').classList.add('hidden');
            const success = document.getElementById('booking-success');
            success.classList.remove('hidden');
            document.getElementById('booking-success-msg').textContent = data.message;
            document.getElementById('booking-ref').textContent = `Booking ID: ${data.booking.id}`;
        } else {
            alert(data.message || 'Booking failed. Please try again.');
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Confirm Appointment';
        }
    } catch (err) {
        console.error('Booking error:', err);
        alert('Connection error. Please check the server.');
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Confirm Appointment';
    }
}
