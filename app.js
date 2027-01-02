// --- GLOBAL ERROR BOUNDARY ---
window.onerror = function (msg, url, line, col, error) {
    console.error("Global Error Caught:", msg, "at", line, ":", col);
    // Silent fail to keep UI running if possible
    return true;
};

window.onunhandledrejection = function (event) {
    console.error("Unhandled Promise Rejection:", event.reason);
};

// --- PREMIUM TOAST NOTIFICATION SYSTEM (Única implementación unificada) ---
function showToast(message, type = 'info', duration = 4000) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    // Normalizar si se pasó una clase fa-* por compatibilidad
    let icon = 'fa-info-circle';
    let toastType = type;
    if (type && type.startsWith('fa-')) {
        icon = type;
        toastType = 'info';
    } else if (type === 'success') {
        icon = 'fa-check-circle';
    } else if (type === 'error') {
        icon = 'fa-exclamation-circle';
    } else if (type === 'warning') {
        icon = 'fa-exclamation-triangle';
    }

    const safeMsg = typeof window.escapeHtml === 'function' ? window.escapeHtml(message) : String(message);
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${toastType}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${icon}"></i>
            <span>${safeMsg}</span>
        </div>
        <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 450);
    }, duration);
}

const APP_VERSION = "4.2.27-NAVIDAD-2026";
const FIREBASE_STATE_ROOT = "presence/online/__torneo_navidad_2026";
const FIREBASE_STATE_PATH = `${FIREBASE_STATE_ROOT}/state`;
const FIREBASE_EVENT_ROOT = "presence/online/__evento_navidad_2026";
console.log(`🚀 SOMOSPADEL Dashboard v${APP_VERSION} ready.`);

// Helper global para sumar minutos a una hora HH:MM
function addTime(baseTime, mins) {
    const [h, m] = (baseTime || '13:00').split(':').map(Number);
    const date = new Date(2026, 0, 1, h || 0, (m || 0) + mins);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// Helper global para mostrar franja horaria "HH:MM - HH:MM" (por defecto 30 min)
function formatMatchTimeRange(startTime, durationMins = 30) {
    if (!startTime || typeof startTime !== 'string') return 'TBD';
    const clean = startTime.trim();
    if (!/^\d{1,2}:\d{2}$/.test(clean)) return clean;
    return `${clean} - ${addTime(clean, durationMins)}`;
}

function safeHtml(str) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// --- PREMIUM CONFETTI ENGINE ---
function triggerConfetti() {
    let container = document.getElementById('confetti-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'confetti-container';
        container.className = 'confetti-container';
        container.style.display = 'block';
        document.body.appendChild(container);
    }

    container.innerHTML = '';
    container.style.display = 'block';

    const colors = ['#ccff00', '#ffffff', '#00f2ff', '#ff00ea'];

    for (let i = 0; i < 50; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.animation = `confetti-fall ${Math.random() * 2 + 3}s linear forwards`;
        piece.style.animationDelay = Math.random() * 2 + 's';
        container.appendChild(piece);
    }

    setTimeout(() => {
        container.style.display = 'none';
        container.innerHTML = '';
    }, 5000);
}

// --- LIVE USERS GADGET LOGIC (Presencia Real con Firebase + Poblaciones en Directo) ---
window.__liveOnlineUsers = [];
window.__myVisitorLocation = null;

function getCountryFlagEmoji(code) {
    if (!code || typeof code !== 'string' || code.length !== 2) return '🌍';
    const upper = code.toUpperCase();
    return String.fromCodePoint(...[...upper].map(c => 127397 + c.charCodeAt(0)));
}

function getVisitorDeviceLabel() {
    const ua = navigator.userAgent || '';
    if (/iPad|Tablet/i.test(ua)) return 'Tablet';
    if (/Mobi|Android|iPhone|iPod/i.test(ua)) return 'Móvil';
    return 'Ordenador';
}

async function detectVisitorLocation() {
    if (window.__myVisitorLocation) return window.__myVisitorLocation;
    try {
        const cached = sessionStorage.getItem('sp_visitor_geo_v1');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.city) {
                window.__myVisitorLocation = parsed;
                return parsed;
            }
        }
    } catch (_) {}

    const providers = [
        async () => {
            const r = await fetch('https://ipwho.is/?lang=es', { cache: 'no-store' });
            if (!r.ok) return null;
            const d = await r.json();
            if (!d || d.success === false) return null;
            return {
                city: d.city || '',
                region: d.region || '',
                country: d.country || 'España',
                countryCode: d.country_code || 'ES'
            };
        },
        async () => {
            const r = await fetch('https://get.geojs.io/v1/ip/geo.json', { cache: 'no-store' });
            if (!r.ok) return null;
            const d = await r.json();
            if (!d || (!d.city && !d.country)) return null;
            return {
                city: d.city || '',
                region: d.region || '',
                country: d.country || 'España',
                countryCode: d.country_code || 'ES'
            };
        }
    ];

    for (const fetchGeo of providers) {
        try {
            const loc = await fetchGeo();
            if (loc && (loc.city || loc.region || loc.country)) {
                const clean = {
                    city: loc.city || loc.region || 'Barcelona',
                    region: loc.region || '',
                    country: loc.country || 'España',
                    countryCode: loc.countryCode || 'ES'
                };
                window.__myVisitorLocation = clean;
                try { sessionStorage.setItem('sp_visitor_geo_v1', JSON.stringify(clean)); } catch (_) {}
                return clean;
            }
        } catch (_) {}
    }

    const fallback = { city: 'Barcelona', region: 'Cataluña', country: 'España', countryCode: 'ES' };
    window.__myVisitorLocation = fallback;
    return fallback;
}

function initLiveUsersGadget() {
    const el = document.getElementById('liveUsersCount');
    const feed = document.getElementById('userLocationFeed');
    if (!el) return;

    if (feed) feed.innerHTML = '';

    const device = getVisitorDeviceLabel();
    const page = window.location.pathname.includes('admin') ? 'admin' : 'dashboard';

    if (window.isFirebaseActive && window.db) {
        const presenceListRef = window.db.ref('presence/online');
        const connectedRef = window.db.ref('.info/connected');

        connectedRef.on('value', (snap) => {
            if (snap.val() === true) {
                const myRef = presenceListRef.push();
                myRef.onDisconnect().remove();
                const basePayload = {
                    ts: firebase.database.ServerValue.TIMESTAMP,
                    joinedAt: Date.now(),
                    page,
                    device,
                    city: (window.__myVisitorLocation && window.__myVisitorLocation.city) || 'Conectando...',
                    region: (window.__myVisitorLocation && window.__myVisitorLocation.region) || '',
                    country: (window.__myVisitorLocation && window.__myVisitorLocation.country) || 'España',
                    countryCode: (window.__myVisitorLocation && window.__myVisitorLocation.countryCode) || 'ES'
                };
                myRef.set(basePayload).then(() => {
                    detectVisitorLocation().then((loc) => {
                        if (!loc) return;
                        myRef.update({
                            ts: firebase.database.ServerValue.TIMESTAMP,
                            city: loc.city,
                            region: loc.region,
                            country: loc.country,
                            countryCode: loc.countryCode
                        }).catch(() => {});
                    });
                }).catch((err) => {
                    console.warn('No se pudo registrar presencia online:', err);
                });
            }
        });

        presenceListRef.on('value', (snap) => {
            const list = [];
            snap.forEach(child => {
                if (child.key && !child.key.startsWith('__')) {
                    const val = child.val() || {};
                    list.push({
                        id: child.key,
                        city: val.city || 'Barcelona',
                        region: val.region || '',
                        country: val.country || 'España',
                        countryCode: val.countryCode || 'ES',
                        device: val.device || 'Móvil',
                        page: val.page || 'dashboard',
                        joinedAt: val.ts || val.joinedAt || Date.now()
                    });
                }
            });
            window.__liveOnlineUsers = list;
            el.textContent = list.length > 0 ? list.length : 1;
            if (document.getElementById('online-audience-modal')?.classList.contains('is-open')) {
                renderOnlineAudienceModalContent();
            }
        });
    } else {
        el.textContent = '1';
        detectVisitorLocation().then((loc) => {
            window.__liveOnlineUsers = [{
                id: 'local',
                city: loc.city,
                region: loc.region,
                country: loc.country,
                countryCode: loc.countryCode,
                device,
                page,
                joinedAt: Date.now()
            }];
            if (document.getElementById('online-audience-modal')?.classList.contains('is-open')) {
                renderOnlineAudienceModalContent();
            }
        });
    }
}

function renderOnlineAudienceModalContent() {
    const body = document.getElementById('online-audience-body');
    if (!body) return;

    const rawList = (window.__liveOnlineUsers && window.__liveOnlineUsers.length > 0)
        ? window.__liveOnlineUsers
        : [{
            id: 'me',
            city: (window.__myVisitorLocation && window.__myVisitorLocation.city) || 'Barcelona',
            region: (window.__myVisitorLocation && window.__myVisitorLocation.region) || 'Cataluña',
            country: (window.__myVisitorLocation && window.__myVisitorLocation.country) || 'España',
            countryCode: (window.__myVisitorLocation && window.__myVisitorLocation.countryCode) || 'ES',
            device: getVisitorDeviceLabel(),
            page: 'dashboard',
            joinedAt: Date.now()
        }];

    const total = rawList.length;
    const byCityMap = new Map();
    rawList.forEach(u => {
        const cityLabel = (u.city && u.city !== 'Conectando...') ? u.city : 'Barcelona';
        const key = `${cityLabel}|${u.region || ''}|${u.countryCode || 'ES'}`;
        if (!byCityMap.has(key)) {
            byCityMap.set(key, {
                city: cityLabel,
                region: u.region || '',
                country: u.country || 'España',
                countryCode: u.countryCode || 'ES',
                count: 0,
                devices: { Móvil: 0, Tablet: 0, Ordenador: 0 }
            });
        }
        const entry = byCityMap.get(key);
        entry.count += 1;
        entry.devices[u.device] = (entry.devices[u.device] || 0) + 1;
    });

    const cities = [...byCityMap.values()].sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
    const uniqueCitiesCount = cities.length;

    const citiesHtml = cities.map((c, idx) => {
        const pct = Math.max(8, Math.round((c.count / total) * 100));
        const flag = getCountryFlagEmoji(c.countryCode);
        const subLoc = [c.region, c.country].filter(Boolean).join(' · ');
        const medal = idx === 0 ? '🏆' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '📍'));
        return `
            <div class="oa-city-row">
                <div class="oa-city-top">
                    <div class="oa-city-name">
                        <span class="oa-medal">${medal}</span>
                        <span class="oa-flag">${flag}</span>
                        <div>
                            <strong>${escapeHtml(c.city)}</strong>
                            ${subLoc ? `<span class="oa-city-sub">${escapeHtml(subLoc)}</span>` : ''}
                        </div>
                    </div>
                    <div class="oa-city-count">
                        <strong>${c.count}</strong>
                        <span>${c.count === 1 ? 'persona' : 'personas'}</span>
                    </div>
                </div>
                <div class="oa-bar-track">
                    <div class="oa-bar-fill" style="width:${pct}%;"></div>
                </div>
            </div>
        `;
    }).join('');

    const recentHtml = rawList
        .slice()
        .sort((a, b) => (b.joinedAt || 0) - (a.joinedAt || 0))
        .slice(0, 12)
        .map(u => {
            const flag = getCountryFlagEmoji(u.countryCode);
            const cityLabel = (u.city && u.city !== 'Conectando...') ? u.city : 'Barcelona';
            const devIcon = u.device === 'Móvil' ? 'fa-mobile-alt' : (u.device === 'Tablet' ? 'fa-tablet-alt' : 'fa-laptop');
            return `
                <div class="oa-live-chip">
                    <span class="oa-live-dot"></span>
                    <span>${flag} <strong>${escapeHtml(cityLabel)}</strong>${u.region ? `, ${escapeHtml(u.region)}` : ''}</span>
                    <span class="oa-dev-badge"><i class="fas ${devIcon}"></i> ${escapeHtml(u.device || 'Móvil')}</span>
                </div>
            `;
        }).join('');

    body.innerHTML = `
        <div class="oa-hero-grid">
            <div class="oa-kpi oa-kpi-live">
                <div class="oa-kpi-num"><span class="oa-pulse-dot"></span>${total}</div>
                <div class="oa-kpi-label">${total === 1 ? 'Persona viendo ahora' : 'Personas viendo ahora'}</div>
            </div>
            <div class="oa-kpi oa-kpi-cities">
                <div class="oa-kpi-num">🌍 ${uniqueCitiesCount}</div>
                <div class="oa-kpi-label">${uniqueCitiesCount === 1 ? 'Población conectada' : 'Poblaciones conectadas'}</div>
            </div>
        </div>

        <div class="oa-section-title"><i class="fas fa-map-marker-alt"></i> ¿Desde qué poblaciones nos siguen?</div>
        <div class="oa-cities-list">${citiesHtml}</div>

        <div class="oa-section-title"><i class="fas fa-broadcast-tower"></i> Conexiones activas en directo</div>
        <div class="oa-live-chips">${recentHtml}</div>
    `;
}

function openOnlineAudienceModal() {
    let modal = document.getElementById('online-audience-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'online-audience-modal';
        modal.className = 'oa-modal-backdrop';
        modal.innerHTML = `
            <div class="oa-modal-card" role="dialog" aria-modal="true" aria-labelledby="oa-modal-title">
                <div class="oa-modal-header">
                    <div class="oa-modal-title-wrap">
                        <span class="oa-live-pill"><span class="oa-pulse-dot"></span> EN DIRECTO</span>
                        <h3 id="oa-modal-title">Audiencia del Torneo</h3>
                    </div>
                    <button type="button" class="oa-close-btn" onclick="closeOnlineAudienceModal()" aria-label="Cerrar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="online-audience-body" class="oa-modal-body"></div>
            </div>
        `;
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeOnlineAudienceModal();
        });
        document.body.appendChild(modal);
    }

    renderOnlineAudienceModalContent();
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    // Si aún no tenemos la ubicación local, detectarla y refrescar
    if (!window.__myVisitorLocation) {
        detectVisitorLocation().then(() => renderOnlineAudienceModalContent());
    }
}

function closeOnlineAudienceModal() {
    const modal = document.getElementById('online-audience-modal');
    if (modal) modal.classList.remove('is-open');
    document.body.style.overflow = '';
}
window.openOnlineAudienceModal = openOnlineAudienceModal;
window.closeOnlineAudienceModal = closeOnlineAudienceModal;

document.addEventListener('DOMContentLoaded', initLiveUsersGadget);

const RAW_TEAMS = {
    "4ª Femenina": {
        "A": [
            "Yolanda Gaset", "Vanessa Saura",
            "Cristina López", "Dilia Rodríguez",
            "Sonia Lo.", "Sonja Nijhof",
            "Clara Bassols", "Reka Súgar",
            "Coral Nova", "Carla Soto",
            "Anna Gaseni", "Anna Polo"
        ]
    },
    "4ª Masculina": {
        "A": ["Julio Jiménez", "Jose Barral", "Albert Estrella", "Joel Haro", "Diego Valdés", "Diego Di Pietro", "Eloy Arrabal", "Edu Pardo"],
        "B": ["Miguel Muñoz", "Alberto Muñoz", "Bernat Pecharoman", "Pol Tregon", "Óscar Coscolín", "Ernesto Rodera", "Javier González", "Jose García"]
    },
    "3ª Masculina": {
        "A": ["Eloy Arrabal", "Vlady Starciuc", "Pablo Kellerman", "Pau Mena", "Octavi Navarro", "Néstor López", "Iberio Pérez", "Pablo Brun"],
        "B": ["Aitor Davalillo", "Izak Davalillo", "Luis Pino", "Pol Berenguer", "Izan Tinoco", "David Otín", "Xavi Perea", "Edgar Rodríguez"]
    },
    "4ª Mixta": {
        "A": ["Álex Cuadra", "Pili Jorques", "Julio Jiménez", "Sonja Nijhof", "Natalia Guasch", "Javier Frauca", "Suzanne Jansen", "Miguel Alegría"],
        "B": ["Cristina López", "Javi León", "Lola Caro", "Antonio Navajas", "Ángel Naranjo", "Anna Soler", "Teresa Gómez", "Roberto Sanchís"],
        "C": ["Sergio Albert", "Gemma Saveedra", "Esther Carrillo", "David Messeger", "Jordi Díaz", "Mari Carmen", "Mario Sanz", "Lucía León"],
        "D": ["Sonia López", "Toni Millán", "Carlota Calabuig", "Jordi Seuba", "Jessica Arteaga", "Fernando Alvarado", "Maria Lluisa", "Enrique Fontoba"]
    },
    "3ª Mixta": {
        "A": [
            "Laura Naya", "Xavi Pérez",
            "Silvia León", "Eric Galán",
            "Gemma Morales", "Joaquín Górriz",
            "Verónica Silva", "Pedro Roca"
        ],
        "B": [
            "Laia Gómez", "Carlos Lao",
            "Jessica Amores", "Sergio Gautier",
            "Roger Prat", "María Anelo",
            "Laura Morgado", "Rodrigo Carvallo"
        ]
    }
};

const SCHEDULE_CONFIG = {
    "13:00": [
        { cat: "3ª Masculina", groups: ["A"], courts: ["Pista 1", "Pista 4"] },
        { cat: "3ª Masculina", groups: ["B"], courts: ["Pista 7", "Pista 10"] },
        { cat: "4ª Masculina", groups: ["B"], courts: ["Pista 5", "Pista 6"] },
        { cat: "4ª Mixta", groups: ["A"], courts: ["Pista 2", "Pista 3"] },
        { cat: "4ª Mixta", groups: ["B"], courts: ["Pista 8", "Pista 9"] }
    ],
    "14:40": [
        { cat: "4ª Femenina", groups: ["A"], courts: ["Pista 1", "Pista 4", "Pista 7"] },
        { cat: "4ª Masculina", groups: ["A"], courts: ["Pista 8", "Pista 9"] },
        { cat: "4ª Mixta", groups: ["C"], courts: ["Pista 2", "Pista 3"] },
        { cat: "4ª Mixta", groups: ["D"], courts: ["Pista 5", "Pista 6"] },
        { cat: "3ª Mixta", groups: ["A"], courts: ["Pista 11", "Pista 12"] },
        { cat: "3ª Mixta", groups: ["B"], courts: ["Pista 13", "Pista 14"] }
    ]
};

// --- DATA INITIALIZATION ---

function generateInitialData() {
    console.log("Generating Initial Data...");
    const data = {
        editionVersion: APP_VERSION,
        matches: [],
        groups: [],
        categories: [],
        playoffs: []
    };

    // Helper to add time
    const addTime = (baseTime, mins) => {
        const [h, m] = baseTime.split(':').map(Number);
        const date = new Date(2025, 0, 1, h, m + mins);
        return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    };

    Object.entries(RAW_TEAMS).forEach(([category, groups]) => {
        if (!data.categories.includes(category)) data.categories.push(category);

        Object.entries(groups).forEach(([groupName, rawPlayers]) => {
            if (!data.groups.includes(groupName)) data.groups.push(groupName);

            // COMBINE PLAYERS INTO PAIRS
            const teams = [];
            for (let i = 0; i < rawPlayers.length; i += 2) {
                if (rawPlayers[i + 1]) {
                    teams.push(`${rawPlayers[i]} / ${rawPlayers[i + 1]}`);
                } else {
                    teams.push(rawPlayers[i]); // Loner
                }
            }

            // Find schedule config
            let startBase = "13:00"; // Default
            let courts = [];

            // Determine Shift and Courts
            Object.keys(SCHEDULE_CONFIG).forEach(timeBlock => {
                const config = SCHEDULE_CONFIG[timeBlock].find(c => c.cat === category && c.groups.includes(groupName));
                if (config) {
                    startBase = timeBlock;
                    courts = config.courts;
                }
            });

            // Round Robin Logic
            const teamCount = teams.length;
            let pairings = [];

            if (teamCount === 4) {
                pairings = [
                    [[0, 1], [2, 3]], // Round 1
                    [[0, 2], [1, 3]], // Round 2
                    [[0, 3], [1, 2]]  // Round 3
                ];
            } else if (teamCount === 6) {
                // 3 rounds of 3 matches each (as per grid capacity)
                // Standard RR for 6 teams would be 5 rounds, but grid has 3 slots for 3 courts.
                pairings = [
                    [[0, 1], [2, 3], [4, 5]], // Round 1
                    [[0, 2], [1, 4], [3, 5]], // Round 2
                    [[0, 3], [1, 5], [2, 4]]  // Round 3
                ];
            } else if (teamCount === 3) {
                // Standard 3-team Round Robin (3 rounds, 1 match per round)
                pairings = [
                    [[0, 1]], // Round 1
                    [[1, 2]], // Round 2
                    [[0, 2]]  // Round 3
                ];
            } else if (teamCount === 2) {
                // Special case for groups with only 2 teams (e.g. 3ª Masculina B)
                // They play each other 3 times to maintain schedule density
                pairings = [
                    [[0, 1]], // Match 1
                    [[0, 1]], // Match 2
                    [[0, 1]]  // Match 3
                ];
            }

            pairings.forEach((roundPairs, roundIdx) => {
                const time = addTime(startBase, roundIdx * 30);

                roundPairs.forEach((pair, pairIdx) => {
                    const idxA = pair[0];
                    const idxB = pair[1];

                    if (teams[idxA] && teams[idxB]) {
                        const courtIdx = (courts.length >= 4 && roundPairs.length === 2)
                            ? ((roundIdx * 2 + pairIdx) % courts.length)
                            : (pairIdx % courts.length);
                        const court = courts[courtIdx] || "Pista ?";
                        data.matches.push({
                            id: data.matches.length + 1,
                            teamA: teams[idxA],
                            teamB: teams[idxB],
                            scoreA: null,
                            scoreB: null,
                            court: court,
                            time: time,
                            category: category,
                            group: groupName,
                            status: "pending",
                            stage: 'group'
                        });
                    }
                });
            });
        });

        // GENERATE PLAYOFFS FOR THIS CATEGORY
        const groupList = Object.keys(groups).sort();
        const numGroups = groupList.length;

        // STRICT CONFIGURATION FROM USER
        const PLAYOFF_CONFIG = {
            "4ª Femenina": {
                hasQuarters: false,
                s_courts: ["Pista 5", "Pista 6"],
                s_time: "16:50",
                f_court: "Pista 3",
                f_time: "17:50"
            },
            "3ª Masculina": {
                hasQuarters: false,
                s_courts: ["Pista 5", "Pista 6"],
                s_time: "16:10",
                f_court: "Pista 2",
                f_time: "16:50"
            },
            "4ª Masculina": {
                hasQuarters: false,
                s_courts: ["Pista 3", "Pista 4"],
                s_time: "16:50",
                f_court: "Pista 2",
                f_time: "17:20"
            },
            "4ª Mixta": {
                hasQuarters: true,
                q_courts: ["Pista 1", "Pista 4", "Pista 7", "Pista 10"],
                q_time: "16:10",
                s_courts: ["Pista 3", "Pista 4"],
                s_time: "17:20",
                f_court: "Pista 2",
                f_time: "17:50"
            },
            "3ª Mixta": {
                hasQuarters: false,
                s_courts: ["Pista 2", "Pista 3"],
                s_time: "16:10",
                f_court: "Pista 1",
                f_time: "16:50"
            }
        };

        const config = PLAYOFF_CONFIG[category];

        if (config) {
            // Quarters
            if (config.hasQuarters) {
                const qCourts = config.q_courts || ["Pista ?", "Pista ?", "Pista ?", "Pista ?"];
                for (let i = 1; i <= 4; i++) {
                    data.matches.push({
                        id: 10000 + data.matches.length,
                        matchName: `Cuartos ${i}`,
                        teamA: `TBD Q${i}A`, teamB: `TBD Q${i}B`,
                        scoreA: null, scoreB: null,
                        status: "pending", stage: "quarter",
                        category: category,
                        time: config.q_time || "16:30",
                        court: qCourts[i - 1] || "Pista ?"
                    });
                }
            }

            // Semis
            const sCourts = config.s_courts || ["Pista ?", "Pista ?"];
            for (let i = 1; i <= 2; i++) {
                let teamA, teamB;
                if (config.hasQuarters) {
                    teamA = `Ganador Cuartos ${i * 2 - 1}`;
                    teamB = `Ganador Cuartos ${i * 2}`;
                } else {
                    teamA = `TBD S${i}A`;
                    teamB = `TBD S${i}B`;
                }

                data.matches.push({
                    id: 20000 + data.matches.length,
                    matchName: `Semi ${i}`,
                    teamA: teamA, teamB: teamB,
                    scoreA: null, scoreB: null,
                    status: "pending", stage: "semi",
                    category: category,
                    time: config.s_time || "17:00",
                    court: sCourts[i - 1] || "Pista ?"
                });
            }

            // Final
            data.matches.push({
                id: 30000 + data.matches.length,
                matchName: "Final",
                teamA: "Ganador Semi 1", teamB: "Ganador Semi 2",
                scoreA: null, scoreB: null,
                status: "pending", stage: "final",
                category: category,
                time: config.f_time || "17:45",
                court: config.f_court || "Pista 1"
            });

        } else if (numGroups === 1) {
            // Fallback for single group direct final (unlikely given list, but safety)
            data.matches.push({
                id: 30000 + data.matches.length,
                matchName: "Final",
                teamA: "1º Grupo A", teamB: "2º Grupo A",
                scoreA: null, scoreB: null,
                status: "pending", stage: "final",
                category: category, time: "18:30", court: "Pista 1"
            });
        }
    });

    data.groups = [...new Set(data.groups)].sort();
    console.log("Initial Data Generated:", data.matches.length, "matches.");
    return data;
}

// --- STATE MANAGEMENT ---
// Force initial setup if data is corrupt or missing or version changed
(function checkVersionReset() {
    const savedVersion = localStorage.getItem('APP_VERSION_SYNC');
    if (savedVersion !== APP_VERSION) {
        console.warn("New Version Detected. Clearing stale localStorage...");
        localStorage.removeItem('tournamentData');
        localStorage.setItem('APP_VERSION_SYNC', APP_VERSION);
    }
})();

window.tournamentData = (function () {
    try {
        const stored = localStorage.getItem('tournamentData');

        // If we have BAKED_DATA and NO local storage, use BAKED_DATA
        // DISABLED FOR RESTORATION: Always force generation from RAW_TEAMS in app.js
        /* if (typeof BAKED_DATA !== 'undefined' && !stored) {
            console.log("📦 Using BAKED_DATA for fresh load.");
            return BAKED_DATA;
        } */

        if (!stored) return null;
        return JSON.parse(stored);
    } catch (e) { return null; }
})();

// Parche oficial automático (idempotente): corrige nombres y migra 4ª Femenina a Grupo Único de 6 parejas
function applyOfficialTournamentPatches(data) {
    if (!data || !Array.isArray(data.matches)) return false;
    let changed = false;

    const NAME_REPLACEMENTS = [
        ['Sobrina Sonia', 'Lucía León'],
        ['sobrina sonia', 'Lucía León'],
        ['Héctor López', 'Néstor López'],
        ['Hector Lopez', 'Néstor López'],
        ['Héctor Lopez', 'Néstor López'],
        ['Hector López', 'Néstor López']
    ];

    const fixName = (str) => {
        if (typeof str !== 'string') return str;
        let out = str;
        for (const [from, to] of NAME_REPLACEMENTS) {
            if (out.includes(from)) out = out.split(from).join(to);
        }
        return out;
    };

    // 1. Corregir nombres en todos los partidos
    data.matches.forEach(m => {
        if (typeof m.teamA === 'string') {
            const nextA = fixName(m.teamA);
            if (nextA !== m.teamA) { m.teamA = nextA; changed = true; }
        }
        if (typeof m.teamB === 'string') {
            const nextB = fixName(m.teamB);
            if (nextB !== m.teamB) { m.teamB = nextB; changed = true; }
        }
    });

    // Corregir también si el usuario tenía guardado uno de estos nombres como su pareja favorita
    try {
        const fav = localStorage.getItem('somospadel_my_team');
        if (fav) {
            const nextFav = fixName(fav);
            if (nextFav !== fav) localStorage.setItem('somospadel_my_team', nextFav);
        }
    } catch (_) {}

    // 2. Migrar 4ª Femenina a Grupo Único de 6 parejas (9 partidos = 3 por pareja de 30 min) si aún está en 2 grupos (A y B)
    const femGroupMatches = data.matches.filter(m =>
        m.category === '4ª Femenina' && (!m.stage || m.stage === 'group')
    );
    const hasFemGroupB = femGroupMatches.some(m => String(m.group || '').toUpperCase() === 'B');
    const femHasScores = femGroupMatches.some(m =>
        m.status === 'finished' || m.status === 'live' ||
        (m.scoreA !== null && m.scoreA !== undefined && m.scoreA !== '' && Number(m.scoreA) > 0) ||
        (m.scoreB !== null && m.scoreB !== undefined && m.scoreB !== '' && Number(m.scoreB) > 0)
    );

    if ((hasFemGroupB || femGroupMatches.length !== 9) && !femHasScores) {
        const fresh = generateInitialData();
        const freshFemMatches = fresh.matches.filter(m => m.category === '4ª Femenina');
        if (freshFemMatches.length > 0) {
            data.matches = [
                ...data.matches.filter(m => m.category !== '4ª Femenina'),
                ...freshFemMatches
            ];
            changed = true;
            console.log('✅ Migración automática aplicada: 4ª Femenina -> Grupo Único de 6 parejas (9 partidos).');
        }
    }

    // 3. Si los datos de la nube son de una versión anterior y aún no se ha jugado ningún partido,
    // regenerar todos los grupos desde RAW_TEAMS para que cuadren los cambios oficiales de grupos/parejas.
    const anyPlayed = data.matches.some(m =>
        m.status === 'finished' || m.status === 'live' ||
        (m.scoreA !== null && m.scoreA !== undefined && m.scoreA !== '' && Number(m.scoreA) > 0) ||
        (m.scoreB !== null && m.scoreB !== undefined && m.scoreB !== '' && Number(m.scoreB) > 0)
    );
    if (data.editionVersion !== APP_VERSION && !anyPlayed) {
        const fresh = generateInitialData();
        data.matches = fresh.matches;
        data.groups = fresh.groups;
        data.categories = fresh.categories;
        data.editionVersion = APP_VERSION;
        changed = true;
        console.log(`✅ Grupos actualizados automáticamente a la versión ${APP_VERSION}.`);
    }

    // 4. Migración automática de grupos, pistas y resultados reales R1 de 3ª Mixta
    const mix3GroupMatches = data.matches.filter(m => m.category === '3ª Mixta' && m.stage === 'group');
    const hasOld3MixGroups = mix3GroupMatches.some(m =>
        m.group === 'A' && (
            /(Roger\s+Prat|Jessica\s+Amores|Laia\s+G[oó]mez|Laura\s+Morgado)/i.test(m.teamA || '') ||
            /(Roger\s+Prat|Jessica\s+Amores|Laia\s+G[oó]mez|Laura\s+Morgado)/i.test(m.teamB || '')
        )
    );
    if (hasOld3MixGroups) {
        const fresh = generateInitialData();
        const fresh3MixGroupMatches = fresh.matches
            .filter(m => m.category === '3ª Mixta' && m.stage === 'group')
            .map(m => {
                // Precargar resultados reales ya jugados de Ronda 1
                if (/Laura\s+Naya/i.test(m.teamA) && /Silvia\s+Le[oó]n/i.test(m.teamB)) {
                    return { ...m, scoreA: 7, scoreB: 5, status: 'finished' };
                }
                if (/Gemma\s+Morales/i.test(m.teamA) && /Ver[oó]nica\s+Silva/i.test(m.teamB)) {
                    return { ...m, scoreA: 8, scoreB: 1, status: 'finished' };
                }
                if (/Laia\s+G[oó]mez/i.test(m.teamA) && /Jessica\s+Amores/i.test(m.teamB)) {
                    return { ...m, scoreA: 7, scoreB: 4, status: 'finished' };
                }
                if (/Roger\s+Prat/i.test(m.teamA) && /Laura\s+Morgado/i.test(m.teamB)) {
                    return { ...m, scoreA: 5, scoreB: 6, status: 'finished' };
                }
                return m;
            });
        const otherMatches = data.matches.filter(m => !(m.category === '3ª Mixta' && m.stage === 'group'));
        data.matches = [...otherMatches, ...fresh3MixGroupMatches];
        changed = true;
        console.log('✅ Migración automática aplicada: grupos reales de 3ª Mixta + resultados R1 (7-5, 8-1, 7-4, 5-6).');
    }

    return changed;
}

// Force initial setup if data is corrupt or missing
function validateAndRepairData() {
    try {
        if (!tournamentData || !tournamentData.matches || !Array.isArray(tournamentData.matches)) {
            console.warn("Invalid data structure detected. Using defaults...");
            tournamentData = generateInitialData();
            if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();
            // YA NO GUARDAMOS AQUÍ. Esperamos a que Firebase nos diga si hay algo en la nube.
        }

        applyOfficialTournamentPatches(tournamentData);

        // DE-DUPLICATE CATEGORIES (Fix for duplicates issue)
        if (tournamentData.categories) {
            tournamentData.categories = [...new Set(tournamentData.categories)];
        }

        // Normalizar y aplicar renombrados persistentes guardados con el lápiz (si existen)
        tournamentData.teamRenames = normalizeTeamRenames(tournamentData.teamRenames);
        if (tournamentData.teamRenames.length > 0) {
            tournamentData.matches.forEach(m => {
                const mGroup = m.group || '*';
                const ruleA = tournamentData.teamRenames.find(r =>
                    r.category === m.category && (r.group === mGroup || r.group === '*') && r.from === m.teamA
                );
                if (ruleA && ruleA.to) m.teamA = ruleA.to;

                const ruleB = tournamentData.teamRenames.find(r =>
                    r.category === m.category && (r.group === mGroup || r.group === '*') && r.from === m.teamB
                );
                if (ruleB && ruleB.to) m.teamB = ruleB.to;
            });
        }

        // Ensure all matches have necessary fields without mutating user-edited team names
        tournamentData.matches.forEach(m => {
            if (!m.id) m.id = Math.floor(Math.random() * 100000);
            if (!m.status) m.status = 'pending';
            if (m.scoreA === undefined) m.scoreA = null;
            if (m.scoreB === undefined) m.scoreB = null;
            if (!m.time) m.time = 'TBD';
            if (!m.court) m.court = 'Pista ?';
        });

        // Ensure playoffs exist
        const hasPlayoffs = tournamentData.matches.some(m => m.stage && m.stage !== 'group');
        if (!hasPlayoffs) {
            console.log("Playoffs missing, regenerating structure...");
            const freshData = generateInitialData();
            const playoffMatches = freshData.matches.filter(m => m.stage && m.stage !== 'group');
            tournamentData.matches = [...tournamentData.matches, ...playoffMatches];
            saveState();
        }
    } catch (err) {
        console.error("Recovery failed, generating fresh data", err);
        tournamentData = generateInitialData();
        saveState();
    }
}

function forceSyncSchedule() {
    if (!confirm("⚠️ Esto sobrescribirá TODAS las horas y pistas de la FASE DE GRUPOS según el calendario oficial. ¿Continuar?")) return;

    // Sort and reset
    const groupMatches = tournamentData.matches.filter(m => m.stage === 'group');
    const groupCounters = {};

    groupMatches.forEach(m => {
        const key = `${m.category}-${m.group}`;
        if (!groupCounters[key]) groupCounters[key] = 0;

        let startBase = "13:00";
        let courts = [];
        Object.keys(SCHEDULE_CONFIG).forEach(timeBlock => {
            const config = SCHEDULE_CONFIG[timeBlock].find(c => c.cat === m.category && c.groups.includes(m.group));
            if (config) {
                startBase = timeBlock;
                courts = config.courts;
            }
        });

        const roundIdx = Math.floor(groupCounters[key] / 2);
        const pairIdx = groupCounters[key] % 2;
        const courtIdx = (courts.length >= 4)
            ? ((roundIdx * 2 + pairIdx) % courts.length)
            : (pairIdx % courts.length);

        m.time = addTime(startBase, roundIdx * 30);
        m.court = courts[courtIdx] || "Pista ?";
        groupCounters[key]++;
    });

    saveState();
    alert("Horarios sincronizados con éxito.");
    location.reload();
}

validateAndRepairData();

// --- PATCH: FORCE OFFICIAL PLAYOFF SCHEDULE (ROBUST VERSION) ---
// Patches removed as data is now fresh


let activeMatchesCat = null;
let activeStandingsCat = null;
let activePlayoffCat = null;
let activeAdminCat = null;
let activeAdminPhase = 'group';
let activeAdminSort = 'time'; // 'time' (por defecto más práctico) or 'id'
let activeAdminStatus = 'all'; // 'all' | 'live' | 'pending' | 'finished'
let activeAdminGroup = 'ALL';  // 'ALL' | 'A' | 'B' | ...
let activeAdminTime = 'ALL';   // 'ALL' | '13:30' | '14:00' | ...
let activeMatchesGroup = 'ALL';
let activeMatchesTime = 'ALL';

// Historial de Deshacer (Undo) para Admin
const adminUndoStack = [];
const MAX_UNDO_HISTORY = 25;

// --- MOTOR DE SINCRONIZACIÓN ROBUSTO (Cola Offline + Debounce + Merge Seguro) ---
const PENDING_SYNC_STORAGE_KEY = 'somospadel_pending_sync_matches';
let pendingMatchSyncs = {};
try {
    const savedQueue = localStorage.getItem(PENDING_SYNC_STORAGE_KEY);
    if (savedQueue) pendingMatchSyncs = JSON.parse(savedQueue) || {};
} catch (_) {
    pendingMatchSyncs = {};
}
const matchSyncTimers = {};
const inFlightMatchIds = new Set();
const recentSyncedMatchIds = new Map();
let isFirebaseConnected = false;
let lastLocalWriteTs = 0;

function persistPendingSyncQueue() {
    try {
        const keys = Object.keys(pendingMatchSyncs);
        if (keys.length === 0) {
            localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
        } else {
            localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(pendingMatchSyncs));
        }
    } catch (_) {}
}

function updateCloudSyncIndicator(status, details = '') {
    const indicator = document.getElementById('cloud-status-indicator');
    if (!indicator) return;
    const pendingCount = Object.keys(pendingMatchSyncs).length;

    indicator.classList.remove('sync-online', 'sync-saving', 'sync-offline', 'sync-pending', 'sync-connecting');

    if (status === 'saving') {
        indicator.classList.add('sync-saving');
        indicator.innerHTML = `<i class="fas fa-sync fa-spin"></i> Guardando...`;
        indicator.title = 'Guardando cambios en la nube...';
    } else if (status === 'offline') {
        indicator.classList.add('sync-offline');
        const extra = pendingCount > 0 ? ` (${pendingCount} pend.)` : (details ? ` ${details}` : '');
        indicator.innerHTML = `<i class="fas fa-wifi"></i> Sin conexión${extra}`;
        indicator.title = 'Sin conexión a internet. Los cambios se guardan localmente y se subirán al reconectar.';
    } else if (pendingCount > 0 && status !== 'connecting') {
        indicator.classList.add('sync-pending');
        indicator.innerHTML = `<i class="fas fa-cloud-upload-alt"></i> Pendiente (${pendingCount})`;
        indicator.title = 'Haz clic para sincronizar los cambios pendientes ahora';
    } else if (status === 'online') {
        indicator.classList.add('sync-online');
        indicator.innerHTML = `<span class="sync-pulse-dot"></span> Sincronizado`;
        indicator.title = 'Todo sincronizado en tiempo real. Haz clic para forzar sincronización.';
    } else {
        indicator.classList.add('sync-connecting');
        indicator.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${details || 'Conectando...'}`;
        indicator.title = 'Conectando con Firebase...';
    }
}
window.updateCloudSyncIndicator = updateCloudSyncIndicator;

function normalizeTeamRenames(rawRenames) {
    if (!rawRenames) return [];
    const list = [];
    if (Array.isArray(rawRenames)) {
        rawRenames.forEach(item => {
            if (item && typeof item === 'object' && item.from && item.to) {
                list.push({
                    category: String(item.category || ''),
                    group: String(item.group || '*'),
                    from: String(item.from),
                    to: String(item.to)
                });
            }
        });
        return list;
    }
    if (typeof rawRenames === 'object') {
        Object.entries(rawRenames).forEach(([k, v]) => {
            if (v && typeof v === 'object' && v.from && v.to) {
                list.push({
                    category: String(v.category || ''),
                    group: String(v.group || '*'),
                    from: String(v.from),
                    to: String(v.to)
                });
            } else if (typeof v === 'string' && v.trim()) {
                const parts = k.split('||');
                if (parts.length >= 3) {
                    list.push({
                        category: parts[0],
                        group: parts[1] || '*',
                        from: parts.slice(2).join('||'),
                        to: v.trim()
                    });
                }
            }
        });
    }
    return list;
}

function normalizeCloudTournamentData(cloudData) {
    if (!cloudData || typeof cloudData !== 'object') return null;
    if (cloudData.matches && !Array.isArray(cloudData.matches)) {
        cloudData.matches = Object.values(cloudData.matches).filter(Boolean);
    }
    if (!Array.isArray(cloudData.matches)) cloudData.matches = [];
    if (cloudData.categories && !Array.isArray(cloudData.categories)) {
        cloudData.categories = Object.values(cloudData.categories).filter(Boolean);
    }
    if (!Array.isArray(cloudData.categories)) cloudData.categories = [];
    cloudData.teamRenames = normalizeTeamRenames(cloudData.teamRenames);
    return cloudData;
}

function pushUndoSnapshot(match, actionLabel) {
    if (!match) return;
    adminUndoStack.push({
        label: actionLabel,
        matchId: match.id,
        snapshot: JSON.parse(JSON.stringify(match))
    });
    if (adminUndoStack.length > MAX_UNDO_HISTORY) {
        adminUndoStack.shift();
    }
    updateUndoButtonUI();
}

function updateUndoButtonUI() {
    const btn = document.getElementById('btn-admin-undo');
    if (!btn) return;
    if (adminUndoStack.length === 0) {
        btn.disabled = true;
        btn.style.opacity = '0.45';
        btn.title = 'No hay cambios para deshacer';
    } else {
        btn.disabled = false;
        btn.style.opacity = '1';
        const last = adminUndoStack[adminUndoStack.length - 1];
        btn.title = `Deshacer: ${last.label}`;
    }
}

function undoLastAction() {
    if (adminUndoStack.length === 0) {
        showToast('No hay acciones recientes para deshacer', 'info');
        return;
    }
    const entry = adminUndoStack.pop();
    const idx = tournamentData.matches.findIndex(m => String(m.id) === String(entry.matchId));
    if (idx !== -1) {
        tournamentData.matches[idx] = entry.snapshot;
        saveMatchAtomic(entry.matchId).then(() => {
            showToast(`Deshecho: ${entry.label}`, 'warning');
            if (typeof refreshAdminView === 'function') refreshAdminView();
        });
    }
    updateUndoButtonUI();
}

// Canal instantáneo entre pestañas del mismo navegador (0ms Admin <-> Web <-> TV)
const liveBroadcastChannel = (typeof BroadcastChannel !== 'undefined')
    ? new BroadcastChannel('somospadel_realtime_sync_v4')
    : null;

function notifyLocalTabsInstant() {
    if (!liveBroadcastChannel || !tournamentData) return;
    try {
        liveBroadcastChannel.postMessage({
            ts: Date.now(),
            editionVersion: APP_VERSION,
            data: tournamentData
        });
    } catch (_) {}
}

let __liveRefreshTimer = null;
let __lastLiveRefreshTs = 0;

function runRefreshAllLiveViewsNow(isAdminPage = window.location.pathname.includes('admin.html')) {
    __lastLiveRefreshTs = Date.now();
    if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();
    if (typeof invalidatePlayoffProbCache === 'function') invalidatePlayoffProbCache();
    if (typeof invalidateStatsCache === 'function') invalidateStatsCache();

    if (isAdminPage) {
        if (typeof refreshAdminView === 'function') refreshAdminView();
        if (typeof renderTicker === 'function') renderTicker();
        if (typeof updateHeaderStats === 'function') updateHeaderStats();
        return;
    }

    if (typeof syncTabsToFavoriteTeam === 'function') syncTabsToFavoriteTeam(false);
    if (typeof refreshAllCategoryTabsUI === 'function') refreshAllCategoryTabsUI();
    if (typeof checkMyTeamLiveTransitions === 'function') checkMyTeamLiveTransitions(tournamentData.matches);
    if (typeof renderMyTeamBanner === 'function') renderMyTeamBanner();
    if (typeof renderPlayerHub === 'function') renderPlayerHub();
    if (typeof renderStandings === 'function') renderStandings();
    if (typeof renderMatches === 'function') renderMatches();
    if (typeof renderSchedule === 'function') renderSchedule(false);
    if (typeof renderBrackets === 'function') renderBrackets();
    if (typeof renderTicker === 'function') renderTicker();
    if (typeof updateHeaderStats === 'function') updateHeaderStats();
    if (typeof renderLiveFeed === 'function') renderLiveFeed();
    try {
        const statsTab = document.getElementById('stats-tab');
        if (statsTab && statsTab.style.display !== 'none' && typeof renderStatsCharts === 'function') {
            renderStatsCharts();
        }
    } catch (e) { console.error("Error updating stats:", e); }

    // Si el jugador tiene abierta la ficha en vivo de un partido, refrescarla también al instante
    const detailModal = document.getElementById('match-detail-sheet');
    if (detailModal && detailModal.classList.contains('open') && window.__openMatchDetailId) {
        if (typeof openMatchDetailSheet === 'function') {
            openMatchDetailSheet(window.__openMatchDetailId);
        }
    }
}

function refreshAllLiveViews(isAdminPage = window.location.pathname.includes('admin.html')) {
    if (isAdminPage) {
        runRefreshAllLiveViewsNow(true);
        return;
    }
    const elapsed = Date.now() - __lastLiveRefreshTs;
    if (elapsed >= 250 && !__liveRefreshTimer) {
        runRefreshAllLiveViewsNow(false);
        return;
    }
    clearTimeout(__liveRefreshTimer);
    __liveRefreshTimer = setTimeout(() => {
        __liveRefreshTimer = null;
        runRefreshAllLiveViewsNow(false);
    }, 180);
}
window.refreshAllLiveViews = refreshAllLiveViews;

if (liveBroadcastChannel) {
    liveBroadcastChannel.onmessage = (ev) => {
        const msg = ev && ev.data;
        if (!msg || msg.editionVersion !== APP_VERSION || !msg.data || !Array.isArray(msg.data.matches)) return;
        tournamentData = msg.data;
        refreshAllLiveViews();
    };
}

// Guardado atómico por partido con cola offline, debounce y protección contra sobrescrituras
function saveMatchAtomic(matchId, options = {}) {
    const immediate = options.immediate !== false;

    return new Promise((resolve, reject) => {
        const matchIdx = tournamentData.matches.findIndex(m => String(m.id) === String(matchId));
        if (matchIdx === -1) {
            resolve();
            return;
        }
        matchId = tournamentData.matches[matchIdx].id;

        const nowTs = Date.now();
        lastLocalWriteTs = nowTs;
        pendingMatchSyncs[matchId] = {
            match: { ...tournamentData.matches[matchIdx] },
            updatedAt: nowTs
        };

        const runHeavyLocalAndCloudSync = () => {
            delete matchSyncTimers[matchId];

            if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

            try {
                const dataStr = JSON.stringify(tournamentData);
                localStorage.setItem('tournamentData', dataStr);
                localStorage.setItem('dataTimestamp', Date.now().toString());
            } catch (_) {}

            if (typeof invalidatePlayoffProbCache === 'function') invalidatePlayoffProbCache();
            if (typeof invalidateStatsCache === 'function') invalidateStatsCache();
            persistPendingSyncQueue();
            notifyLocalTabsInstant();

            if (typeof renderTicker === 'function') renderTicker();
            if (typeof updateHeaderStats === 'function') updateHeaderStats();

            if (!window.isFirebaseActive || !window.db) {
                updateCloudSyncIndicator('offline');
                resolve();
                return;
            }

            flushMatchSync(matchId).then(resolve).catch(reject);
        };

        if (matchSyncTimers[matchId]) {
            clearTimeout(matchSyncTimers[matchId]);
        }

        if (immediate) {
            runHeavyLocalAndCloudSync();
        } else {
            updateCloudSyncIndicator('saving');
            // Debounce de 450ms: permite pulsar + / - muy rápido sin bloquear el hilo principal ni saturar Firebase
            matchSyncTimers[matchId] = setTimeout(runHeavyLocalAndCloudSync, 450);
        }
    });
}

function flushMatchSync(matchId) {
    return new Promise((resolve, reject) => {
        const entry = pendingMatchSyncs[matchId];
        if (!entry || !window.isFirebaseActive || !window.db) {
            resolve();
            return;
        }

        if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

        const sentUpdatedAt = entry.updatedAt;
        const matchIdx = tournamentData.matches.findIndex(m => String(m.id) === String(matchId));
        if (matchIdx === -1) {
            delete pendingMatchSyncs[matchId];
            persistPendingSyncQueue();
            resolve();
            return;
        }

        const updates = {};
        updates[`${FIREBASE_STATE_ROOT}/ts`] = Date.now();
        updates[`${FIREBASE_STATE_PATH}/matches/${matchIdx}`] = tournamentData.matches[matchIdx];

        // Incluir siempre TODOS los partidos de eliminatorias completos (saltando matchIdx para NUNCA solapar rutas padre/hijo en Firebase)
        tournamentData.matches.forEach((m, idx) => {
            if (idx === matchIdx) return;
            if (m.stage && m.stage !== 'group') {
                updates[`${FIREBASE_STATE_PATH}/matches/${idx}`] = m;
            }
        });

        inFlightMatchIds.add(String(matchId));
        updateCloudSyncIndicator('saving');

        let updatePromise;
        try {
            updatePromise = window.db.ref().update(updates);
        } catch (syncErr) {
            inFlightMatchIds.delete(String(matchId));
            console.error("Firebase Sync Exception (fallback to full saveState):", syncErr);
            saveState().then(resolve).catch(reject);
            return;
        }

        updatePromise
            .then(() => {
                inFlightMatchIds.delete(String(matchId));
                recentSyncedMatchIds.set(String(matchId), Date.now());

                // Si no hubo otra edición posterior mientras volaba esta escritura, limpiar de la cola
                const currentEntry = pendingMatchSyncs[matchId];
                if (!currentEntry || currentEntry.updatedAt <= sentUpdatedAt) {
                    delete pendingMatchSyncs[matchId];
                    persistPendingSyncQueue();
                } else {
                    // Hubo cambios más nuevos durante el vuelo: reenviar automáticamente
                    flushMatchSync(matchId).catch(() => {});
                }

                if (Object.keys(pendingMatchSyncs).length === 0 && inFlightMatchIds.size === 0) {
                    updateCloudSyncIndicator(isFirebaseConnected ? 'online' : 'offline');
                } else {
                    updateCloudSyncIndicator(isFirebaseConnected ? 'saving' : 'offline');
                }
                resolve();
            })
            .catch(err => {
                inFlightMatchIds.delete(String(matchId));
                console.error("Firebase Atomic Update Error:", err);
                if (err.code === 'PERMISSION_DENIED') {
                    if (typeof window.showFirebaseWritePermissionBanner === 'function') window.showFirebaseWritePermissionBanner();
                    showToast("Sin permiso de escritura en Firebase. Pulsa 'Conectar Nube' o publica firebase-database.rules.json.", "error", 6500);
                } else {
                    showToast("Guardado en local. Se sincronizará al recuperar conexión.", "warning", 3500);
                }
                updateCloudSyncIndicator(isFirebaseConnected ? 'pending' : 'offline');
                reject(err);
            });
    });
}

function flushAllPendingSyncs() {
    const ids = Object.keys(pendingMatchSyncs);
    if (ids.length === 0 || !window.isFirebaseActive || !window.db) return Promise.resolve();

    updateCloudSyncIndicator('saving');

    const sentTimestamps = {};
    const includedIndices = new Set();

    ids.forEach(id => {
        const entry = pendingMatchSyncs[id];
        if (!entry || !entry.match) return;
        const idx = tournamentData.matches.findIndex(m => String(m.id) === String(id));
        if (idx !== -1) {
            tournamentData.matches[idx] = entry.match;
            sentTimestamps[id] = entry.updatedAt;
            includedIndices.add(idx);
            inFlightMatchIds.add(String(id));
        }
    });

    if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

    const updates = {};
    updates[`${FIREBASE_STATE_ROOT}/ts`] = Date.now();

    includedIndices.forEach(idx => {
        updates[`${FIREBASE_STATE_PATH}/matches/${idx}`] = tournamentData.matches[idx];
    });

    // Añadir eliminatorias recalculadas sin solapar jamás índices ya incluidos (evita error ancestor path)
    tournamentData.matches.forEach((m, idx) => {
        if (includedIndices.has(idx)) return;
        if (m.stage && m.stage !== 'group') {
            updates[`${FIREBASE_STATE_PATH}/matches/${idx}`] = m;
        }
    });

    if (Object.keys(includedIndices).length === 0 && includedIndices.size === 0) {
        pendingMatchSyncs = {};
        persistPendingSyncQueue();
        updateCloudSyncIndicator('online');
        return Promise.resolve();
    }

    let updatePromise;
    try {
        updatePromise = window.db.ref().update(updates);
    } catch (syncErr) {
        Object.keys(sentTimestamps).forEach(id => inFlightMatchIds.delete(String(id)));
        console.error("Error síncrono en flushAllPendingSyncs, usando saveState completo:", syncErr);
        return saveState();
    }

    return updatePromise
        .then(() => {
            Object.keys(sentTimestamps).forEach(id => {
                inFlightMatchIds.delete(String(id));
                recentSyncedMatchIds.set(String(id), Date.now());
                if (!pendingMatchSyncs[id] || pendingMatchSyncs[id].updatedAt <= sentTimestamps[id]) {
                    delete pendingMatchSyncs[id];
                }
            });
            persistPendingSyncQueue();
            updateCloudSyncIndicator('online');
            showToast('Cambios pendientes sincronizados con la nube', 'success', 2500);
        })
        .catch(err => {
            Object.keys(sentTimestamps).forEach(id => inFlightMatchIds.delete(String(id)));
            console.error("Error flushing pending syncs:", err);
            updateCloudSyncIndicator(isFirebaseConnected ? 'pending' : 'offline');
        });
}
window.flushAllPendingSyncs = flushAllPendingSyncs;

// Save function completo (para Renombrados al Lápiz, Reset, Simulación, Importación Excel o Forzar Sincro)
function saveState() {
    return new Promise((resolve, reject) => {
        if (tournamentData && typeof tournamentData === 'object') {
            tournamentData.editionVersion = APP_VERSION;
            tournamentData.teamRenames = normalizeTeamRenames(tournamentData.teamRenames);
        }
        if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

        lastLocalWriteTs = Date.now();
        // Al hacer un guardado completo del estado, vaciar cualquier cola vieja para que no pise nombres nuevos
        pendingMatchSyncs = {};
        inFlightMatchIds.clear();
        persistPendingSyncQueue();

        const dataStr = JSON.stringify(tournamentData);
        localStorage.setItem('tournamentData', dataStr);
        localStorage.setItem('dataTimestamp', Date.now().toString());
        if (typeof invalidatePlayoffProbCache === 'function') invalidatePlayoffProbCache();
        if (typeof invalidateStatsCache === 'function') invalidateStatsCache();
        notifyLocalTabsInstant();

        // PUSH TO FIREBASE (Full state sync en nodo aislado de la edición actual, con permiso directo)
        if (window.isFirebaseActive && window.db) {
            updateCloudSyncIndicator('saving');
            try {
                const firebaseSafeState = JSON.parse(dataStr);
                window.db.ref(FIREBASE_STATE_ROOT).set({
                    ts: Date.now(),
                    editionVersion: APP_VERSION,
                    state: firebaseSafeState
                })
                    .then(() => {
                        pendingMatchSyncs = {};
                        persistPendingSyncQueue();
                        updateCloudSyncIndicator('online');
                        console.log("✅ Sincronización completa con Firebase con éxito.");
                        resolve();
                    })
                    .catch(err => {
                        console.error("Firebase Push Error:", err);
                        updateCloudSyncIndicator(isFirebaseConnected ? 'pending' : 'offline');
                        if (err.code === 'PERMISSION_DENIED') {
                            if (typeof window.showFirebaseWritePermissionBanner === 'function') window.showFirebaseWritePermissionBanner();
                            showToast("Sin permisos para guardar en Firebase. Pulsa 'Conectar Nube' o publica las reglas de la DB.", "error", 6500);
                        } else {
                            showToast("Error Firebase: " + err.message, "error", 5000);
                        }
                        reject(err);
                    });
            } catch (syncErr) {
                console.error("Firebase Sync Exception:", syncErr);
                updateCloudSyncIndicator(isFirebaseConnected ? 'pending' : 'offline');
                showToast("Error al preparar datos para la nube: " + (syncErr.message || syncErr), "error", 5000);
                reject(syncErr);
            }
        } else {
            resolve();
        }

        if (typeof renderTicker === 'function') renderTicker();
        if (typeof updateHeaderStats === 'function') updateHeaderStats();
        if (typeof updateUI === 'function' && !window.location.pathname.includes('admin.html')) updateUI();
    });
}

// FUNCIÓN PARA GUARDAR RESULTADO ESPECÍFICO (Solicitada por usuario)
function saveMatchResult(matchName, resultado) {
    if (!matchName || resultado === undefined) return;

    // 1. Actualizar en el estado local (tournamentData)
    const match = tournamentData.matches.find(m => m.matchName === matchName);
    if (match) {
        const scores = resultado.split('-').map(s => s.trim());
        match.scoreA = parseInt(scores[0]) || 0;
        match.scoreB = parseInt(scores[1]) || 0;
        match.status = 'finished';

        // Trigger generic confetti for any finished match
        triggerConfetti();

        saveState();
    }

    // 2. Guardar estado actualizado en Firebase
    if (window.isFirebaseActive && window.db) {
        saveState().catch(() => {});
    }
}

function syncWithFirebase() {
    if (!window.isFirebaseActive || !window.db) {
        console.warn("⚠️ Firebase no está activo o la DB no está inicializada.");
        updateCloudSyncIndicator('offline', '(Local)');
        return;
    }

    updateCloudSyncIndicator('connecting', 'Conectando...');
    console.log("📡 Iniciando escucha de Firebase...");

    // 1. Detectar conexión real con Firebase y reenviar cambios pendientes al reconectar
    const showConnBanner = (mode, msg) => {
        const b = document.getElementById('app-connection-banner');
        const txt = document.getElementById('app-connection-text');
        if (!b || !txt) return;
        if (!mode) {
            b.style.display = 'none';
            return;
        }
        b.className = `app-connection-banner acb-${mode}`;
        txt.textContent = msg;
        b.style.display = 'flex';
    };

    if (!navigator.onLine) {
        showConnBanner('offline', 'Sin conexión a internet · Mostrando últimos datos guardados');
    }

    window.addEventListener('offline', () => {
        showConnBanner('offline', 'Sin conexión a internet · Mostrando últimos datos guardados');
    });
    window.addEventListener('online', () => {
        showConnBanner('loading', 'Conexión recuperada · Sincronizando resultados...');
    });

    window.db.ref('.info/connected').on('value', (snap) => {
        if (snap.val() === true) {
            isFirebaseConnected = true;
            showConnBanner(null);
            console.log("🟢 Conexión establecida con el servidor de Firebase.");
            if (Object.keys(pendingMatchSyncs).length > 0) {
                flushAllPendingSyncs();
            } else {
                updateCloudSyncIndicator('online');
            }
        } else {
            isFirebaseConnected = false;
            console.log("🔴 Conexión perdida con el servidor de Firebase.");
            updateCloudSyncIndicator('offline');
            if (!navigator.onLine) {
                showConnBanner('offline', 'Sin conexión · Mostrando últimos datos guardados');
            }
        }
    });

    // 2. Escuchar cambios en tiempo real del nodo EXCLUSIVO de esta edición (ignora resultados del torneo pasado)
    window.db.ref(FIREBASE_STATE_PATH).on('value', (snapshot) => {
        const rawCloudData = snapshot.val();
        const cloudData = normalizeCloudTournamentData(rawCloudData);

        if (cloudData && Array.isArray(cloudData.matches) && cloudData.matches.length > 0) {
            if (!Array.isArray(cloudData.categories) || cloudData.categories.length === 0) {
                cloudData.categories = [...new Set(cloudData.matches.map(m => m.category).filter(Boolean))];
            }
            cloudData.categories = [...new Set(cloudData.categories)];
            const now = Date.now();
            const isAdminPage = window.location.pathname.includes('admin.html');
            let mergedLocalPending = false;

            if (isAdminPage && Array.isArray(cloudData.matches)) {
                // Preservar partidos que tienen cambios locales pendientes, en vuelo o recién confirmados
                cloudData.matches = cloudData.matches.map(cloudMatch => {
                    const key = String(cloudMatch.id);
                    const pendingEntry = pendingMatchSyncs[cloudMatch.id] || pendingMatchSyncs[key];
                    if (pendingEntry && pendingEntry.match) {
                        mergedLocalPending = true;
                        return pendingEntry.match;
                    }
                    const recentTs = recentSyncedMatchIds.get(key);
                    if (inFlightMatchIds.has(key) || (recentTs && (now - recentTs) < 1200)) {
                        const localMatch = (tournamentData.matches || []).find(m => String(m.id) === key);
                        if (localMatch) {
                            mergedLocalPending = true;
                            return localMatch;
                        }
                    }
                    return cloudMatch;
                });
            }

            const patchedCloud = applyOfficialTournamentPatches(cloudData);
            tournamentData = cloudData;
            // Recalcular SIEMPRE con el motor Reloj Suizo al recibir datos en vivo
            if (typeof updatePlayoffCalculations === 'function') {
                updatePlayoffCalculations();
            }
            window.__lastRealtimeSyncAt = new Date();

            localStorage.setItem('tournamentData', JSON.stringify(tournamentData));

            // Si el panel Admin detectó datos antiguos en la nube (ej. 4ª Fem en 2 grupos o nombres viejos), persistir el parche en Firebase
            if (patchedCloud && isAdminPage && !window.__officialPatchSyncedToCloud) {
                window.__officialPatchSyncedToCloud = true;
                setTimeout(() => {
                    if (typeof saveState === 'function') {
                        saveState().catch(() => {});
                    }
                }, 400);
            }

            // Actualizar indicador de estado
            if (inFlightMatchIds.size > 0) {
                updateCloudSyncIndicator('saving');
            } else if (Object.keys(pendingMatchSyncs).length > 0) {
                updateCloudSyncIndicator(isFirebaseConnected ? 'pending' : 'offline');
            } else {
                updateCloudSyncIndicator('online');
            }

            // En Admin: NO re-renderizar todo el DOM si el evento es eco de nuestra propia edición rápida
            // (evita bloqueos y pérdida de clics al pulsar + / - rápido)
            const isRecentOwnWrite = (now - lastLocalWriteTs) < 2500;
            const hasLocalEditsInProgress = Object.keys(pendingMatchSyncs).length > 0 || inFlightMatchIds.size > 0;
            if (!isAdminPage || (!isRecentOwnWrite && !hasLocalEditsInProgress)) {
                refreshAllLiveViews(isAdminPage);
            }

            // Mostrar notificación solo si el cambio llegó desde otro dispositivo/usuario
            if (!isRecentOwnWrite && window.lastSyncTimestamp && (now - window.lastSyncTimestamp) > 2500) {
                showToast('Resultados actualizados en tiempo real', 'success', 2200);
            }
            window.lastSyncTimestamp = now;
        } else if (!cloudData || !Array.isArray(cloudData.matches) || cloudData.matches.length === 0) {
            // Solo inicializar en la nube si el nodo está realmente vacío (evita bucles entre versiones abiertas)
            console.log(`🆕 Inicializando torneo limpio ${APP_VERSION} en la nube...`);
            if (!tournamentData || tournamentData.editionVersion !== APP_VERSION) {
                tournamentData = generateInitialData();
                if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();
                localStorage.setItem('tournamentData', JSON.stringify(tournamentData));
            }
            window.db.ref(FIREBASE_STATE_ROOT).set({
                ts: Date.now(),
                editionVersion: APP_VERSION,
                state: tournamentData
            }).then(() => {
                updateCloudSyncIndicator('online');
            }).catch(() => {
                updateCloudSyncIndicator(isFirebaseConnected ? 'online' : 'offline');
            });
            if (typeof refreshAllCategoryTabsUI === 'function') refreshAllCategoryTabsUI();
            if (typeof renderMyTeamBanner === 'function') renderMyTeamBanner();
            if (typeof renderPlayerHub === 'function') renderPlayerHub();
            if (typeof renderStandings === 'function') renderStandings();
            if (typeof renderMatches === 'function') renderMatches();
            if (typeof renderSchedule === 'function') renderSchedule(false);
            if (typeof renderBrackets === 'function') renderBrackets();
            if (typeof renderTicker === 'function') renderTicker();
            if (typeof updateHeaderStats === 'function') updateHeaderStats();
            if (typeof refreshAdminView === 'function' && window.location.pathname.includes('admin.html')) refreshAdminView();
        }
    }, (error) => {
        console.error("❌ Error de sincronización Firebase:", error);
        updateCloudSyncIndicator('offline');
    });
}

// ============================================================================
// MOTOR INTELIGENTE BROADCAST DEL MARCADOR EN VIVO (TICKER V4 - WOW EDITION)
// ============================================================================
const tickerEngine = {
    paused: false,
    hoverPaused: false,
    touchPaused: false,
    filterMode: 'auto', // 'auto' | 'live' | 'finished' | 'mine'
    speedPxPerSec: 52,
    scrollPos: 0,
    rafId: null,
    lastFrameTs: 0,
    initialized: false,
    snapshot: new Map(), // matchId -> { status, scoreA, scoreB, court }
    recentUpdates: new Map(), // matchId -> { ts, type, label }
    breakingTimer: null,
    breakingQueue: [],
    activeBreakingMatchId: null,
    touchResumeTimer: null
};

function tickerInitInteractions() {
    if (tickerEngine.initialized) return;
    const viewport = document.getElementById('ticker-viewport');
    if (!viewport) return;
    tickerEngine.initialized = true;

    // Pausa inteligente al pasar el ratón por encima
    viewport.addEventListener('mouseenter', () => {
        tickerEngine.hoverPaused = true;
    });
    viewport.addEventListener('mouseleave', () => {
        tickerEngine.hoverPaused = false;
    });

    // Soporte táctil fluido (pausa al arrastrar y retoma suavemente tras 2.2s)
    viewport.addEventListener('touchstart', () => {
        tickerEngine.touchPaused = true;
        if (tickerEngine.touchResumeTimer) clearTimeout(tickerEngine.touchResumeTimer);
    }, { passive: true });

    viewport.addEventListener('touchend', () => {
        if (tickerEngine.touchResumeTimer) clearTimeout(tickerEngine.touchResumeTimer);
        tickerEngine.touchResumeTimer = setTimeout(() => {
            tickerEngine.touchPaused = false;
        }, 2200);
    }, { passive: true });

    // Rueda del ratón horizontal sobre el ticker
    viewport.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            viewport.scrollLeft += e.deltaY * 1.1;
            tickerEngine.scrollPos = viewport.scrollLeft;
        }
    }, { passive: false });

    // Arrancar bucle de animación suave
    tickerStartLoop();
}

function tickerStartLoop() {
    if (tickerEngine.rafId) return;
    tickerEngine.lastFrameTs = performance.now();

    const step = (now) => {
        const dt = Math.min((now - tickerEngine.lastFrameTs) / 1000, 0.1);
        tickerEngine.lastFrameTs = now;

        const tickerRoot = document.getElementById('results-ticker');
        const viewport = document.getElementById('ticker-viewport');
        const track = document.getElementById('ticker-results');

        if (
            viewport &&
            track &&
            tickerRoot &&
            !tickerRoot.classList.contains('ticker-collapsed') &&
            !tickerEngine.paused &&
            !tickerEngine.hoverPaused &&
            !tickerEngine.touchPaused
        ) {
            const halfWidth = track.scrollWidth / 2;
            if (halfWidth > 0 && track.scrollWidth > viewport.clientWidth) {
                // Sincronizar si hubo scroll manual externo
                if (Math.abs(viewport.scrollLeft - tickerEngine.scrollPos) > 4) {
                    tickerEngine.scrollPos = viewport.scrollLeft;
                }
                tickerEngine.scrollPos += tickerEngine.speedPxPerSec * dt;
                if (tickerEngine.scrollPos >= halfWidth) {
                    tickerEngine.scrollPos -= halfWidth;
                }
                viewport.scrollLeft = tickerEngine.scrollPos;
            }
        }
        tickerEngine.rafId = requestAnimationFrame(step);
    };

    tickerEngine.rafId = requestAnimationFrame(step);
}

function tickerTogglePause(forceState) {
    tickerEngine.paused = typeof forceState === 'boolean' ? forceState : !tickerEngine.paused;
    const btn = document.getElementById('ticker-play-btn');
    const tickerRoot = document.getElementById('results-ticker');
    if (btn) {
        btn.setAttribute('aria-pressed', String(tickerEngine.paused));
        btn.innerHTML = tickerEngine.paused
            ? '<i class="fas fa-play"></i>'
            : '<i class="fas fa-pause"></i>';
        btn.title = tickerEngine.paused ? 'Continuar marcador en vivo' : 'Pausar marcador en vivo';
    }
    if (tickerRoot) {
        tickerRoot.classList.toggle('is-paused', tickerEngine.paused);
    }
}

function tickerStep(direction) {
    const viewport = document.getElementById('ticker-viewport');
    const track = document.getElementById('ticker-results');
    if (!viewport || !track) return;

    const delta = direction * 270;
    const halfWidth = track.scrollWidth / 2;

    if (direction < 0 && viewport.scrollLeft + delta < 0 && halfWidth > viewport.clientWidth) {
        viewport.scrollLeft = Math.max(0, halfWidth + viewport.scrollLeft + delta);
    } else {
        viewport.scrollBy({ left: delta, behavior: 'smooth' });
    }

    // Pequeña pausa de cortesía al navegar manualmente para poder leer
    tickerEngine.touchPaused = true;
    if (tickerEngine.touchResumeTimer) clearTimeout(tickerEngine.touchResumeTimer);
    tickerEngine.touchResumeTimer = setTimeout(() => {
        tickerEngine.touchPaused = false;
    }, 2800);
}

function tickerCycleFilter() {
    const favTeam = localStorage.getItem('somospadel_my_team') || '';
    const modes = favTeam ? ['auto', 'live', 'finished', 'mine'] : ['auto', 'live', 'finished'];
    const idx = modes.indexOf(tickerEngine.filterMode);
    tickerEngine.filterMode = modes[(idx + 1) % modes.length];

    const labelMap = {
        auto: 'AUTO',
        live: 'LIVE',
        finished: 'FINAL',
        mine: 'MI EQ.'
    };
    const labelEl = document.getElementById('ticker-filter-label');
    const btnEl = document.getElementById('ticker-filter-btn');
    if (labelEl) labelEl.textContent = labelMap[tickerEngine.filterMode] || 'AUTO';
    if (btnEl) btnEl.classList.toggle('is-filtered', tickerEngine.filterMode !== 'auto');

    const viewport = document.getElementById('ticker-viewport');
    if (viewport) viewport.scrollLeft = 0;
    renderTicker();
}

function detectTickerNovelties(matches) {
    if (!Array.isArray(matches)) return;
    const now = Date.now();
    const isFirstSnapshot = tickerEngine.snapshot.size === 0;
    const novelties = [];

    matches.forEach(m => {
        const status = m.status || 'pending';
        const scoreA = m.scoreA ?? 0;
        const scoreB = m.scoreB ?? 0;
        const court = m.court || '';
        const prev = tickerEngine.snapshot.get(m.id);

        if (!isFirstSnapshot && prev) {
            const wasLive = prev.status === 'live' || prev.status === 'playing' || prev.status === 'in-play';
            const isLive = status === 'live' || status === 'playing' || status === 'in-play';
            const scoreChanged = prev.scoreA !== scoreA || prev.scoreB !== scoreB;

            if (!wasLive && isLive) {
                const msg = {
                    matchId: m.id,
                    type: 'live',
                    badge: 'EN DIRECTO',
                    text: `${m.court ? m.court.toUpperCase() + ' · ' : ''}${m.teamA} vs ${m.teamB} ¡En juego!`
                };
                novelties.push(msg);
                tickerEngine.recentUpdates.set(m.id, { ts: now, type: 'live', label: 'ARRANCA' });
            } else if (prev.status !== 'finished' && status === 'finished') {
                const msg = {
                    matchId: m.id,
                    type: 'finished',
                    badge: 'FINALIZADO',
                    text: `${m.teamA} ${scoreA} - ${scoreB} ${m.teamB} (${m.category})`
                };
                novelties.push(msg);
                tickerEngine.recentUpdates.set(m.id, { ts: now, type: 'finished', label: 'FINAL' });
            } else if (scoreChanged) {
                const msg = {
                    matchId: m.id,
                    type: 'score',
                    badge: 'NUEVO PUNTO',
                    text: `${m.teamA} ${scoreA} - ${scoreB} ${m.teamB}${m.court ? ' · ' + m.court : ''}`
                };
                novelties.push(msg);
                tickerEngine.recentUpdates.set(m.id, { ts: now, type: 'score', label: 'NUEVO' });
            }
        }

        tickerEngine.snapshot.set(m.id, { status, scoreA, scoreB, court });
    });

    // Limpiar novedades con más de 90 segundos
    for (const [id, info] of tickerEngine.recentUpdates.entries()) {
        if (now - info.ts > 90000) tickerEngine.recentUpdates.delete(id);
    }

    if (novelties.length > 0) {
        tickerEngine.breakingQueue.push(...novelties);
        showNextTickerBreaking();
    }
}

function showNextTickerBreaking() {
    const bar = document.getElementById('ticker-breaking-bar');
    if (!bar) return;
    if (tickerEngine.breakingTimer) return; // Ya hay uno mostrándose

    const next = tickerEngine.breakingQueue.shift();
    if (!next) return;

    const labelEl = document.getElementById('tbb-label');
    const textEl = document.getElementById('tbb-text');
    const actionBtn = document.getElementById('tbb-action');

    bar.classList.remove('type-live', 'type-score', 'type-finished');
    bar.classList.add(`type-${next.type}`);
    if (labelEl) labelEl.textContent = next.badge;
    if (textEl) textEl.textContent = next.text;
    tickerEngine.activeBreakingMatchId = next.matchId;

    if (actionBtn) {
        actionBtn.onclick = () => {
            dismissTickerBreaking();
            if (next.matchId) navigateToMatch(next.matchId);
        };
    }

    bar.hidden = false;
    requestAnimationFrame(() => bar.classList.add('is-visible'));

    tickerEngine.breakingTimer = setTimeout(() => {
        dismissTickerBreaking();
    }, 8500);
}

function dismissTickerBreaking() {
    const bar = document.getElementById('ticker-breaking-bar');
    if (tickerEngine.breakingTimer) {
        clearTimeout(tickerEngine.breakingTimer);
        tickerEngine.breakingTimer = null;
    }
    if (bar) {
        bar.classList.remove('is-visible');
        setTimeout(() => {
            if (!bar.classList.contains('is-visible')) bar.hidden = true;
            if (tickerEngine.breakingQueue.length > 0) showNextTickerBreaking();
        }, 280);
    }
}

window.tickerTogglePause = tickerTogglePause;
window.tickerStep = tickerStep;
window.tickerCycleFilter = tickerCycleFilter;
window.dismissTickerBreaking = dismissTickerBreaking;

// Render results ticker V4 - Smart Broadcast Edition
function renderTicker() {
    const tickerContainer = document.getElementById('ticker-results');
    const viewport = document.getElementById('ticker-viewport');
    if (!tickerContainer) return;

    tickerInitInteractions();
    detectTickerNovelties(tournamentData.matches || []);

    const prevScrollLeft = viewport ? viewport.scrollLeft : 0;
    const favTeam = localStorage.getItem('somospadel_my_team') || '';
    const myTickerMatches = favTeam
        ? tournamentData.matches.filter(m => m.teamA === favTeam || m.teamB === favTeam)
        : [];

    // 1. Collect priority matches
    const live = tournamentData.matches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play');

    // Actualizar estado real en tiempo real en la cabecera del ticker
    const liveCountEl = document.getElementById('ticker-live-count');
    if (liveCountEl) {
        const totalMatches = tournamentData.matches.length;
        const doneMatches = tournamentData.matches.filter(m => m.status === 'finished').length;
        const recentCount = tickerEngine.recentUpdates.size;
        if (recentCount > 0) {
            liveCountEl.textContent = `🔥 ${recentCount} NOVEDAD${recentCount > 1 ? 'ES' : ''} · ${live.length} EN JUEGO`;
            liveCountEl.classList.add('has-live');
        } else if (live.length > 0) {
            liveCountEl.textContent = `⚡ ${live.length} EN JUEGO · ${doneMatches}/${totalMatches} FIN`;
            liveCountEl.classList.add('has-live');
        } else {
            const nextPending = tournamentData.matches
                .filter(m => m.status === 'pending' && m.time)
                .sort((a, b) => String(a.time).localeCompare(String(b.time)))[0];
            liveCountEl.textContent = nextPending
                ? `${doneMatches}/${totalMatches} FIN · PRÓX ${nextPending.time}`
                : `${doneMatches}/${totalMatches} PARTIDOS COMPLETADOS`;
            liveCountEl.classList.remove('has-live');
        }
    }

    const finished = tournamentData.matches
        .filter(m => m.status === 'finished' && m.scoreA !== null)
        .sort((a, b) => b.id - a.id)
        .slice(0, 15);

    const upcoming = tournamentData.matches
        .filter(m => m.status === 'pending')
        .sort((a, b) => a.id - b.id)
        .slice(0, 10);

    // Partidos con novedades recientes primero
    const noveltyMatches = tournamentData.matches.filter(m => tickerEngine.recentUpdates.has(m.id));

    let rawPool = [];
    if (tickerEngine.filterMode === 'live') {
        rawPool = live.length > 0 ? live : upcoming.slice(0, 6);
    } else if (tickerEngine.filterMode === 'finished') {
        rawPool = finished.length > 0 ? finished : [...live, ...upcoming.slice(0, 6)];
    } else if (tickerEngine.filterMode === 'mine' && myTickerMatches.length > 0) {
        rawPool = myTickerMatches;
    } else {
        rawPool = [...noveltyMatches, ...myTickerMatches, ...live, ...finished, ...upcoming];
    }

    const seenTickerIds = new Set();
    let allTickerMatches = rawPool.filter(m => {
        if (seenTickerIds.has(m.id)) return false;
        seenTickerIds.add(m.id);
        return true;
    });

    if (allTickerMatches.length === 0) {
        tickerContainer.innerHTML = '<span class="ticker-empty">ESPERANDO RESULTADOS...</span>';
        return;
    }

    // Construir 1 bloque base y duplicarlo exactamente x2 para bucle infinito sin saltos
    const activeCollaborators = typeof getCollaboratorsList === 'function'
        ? getCollaboratorsList(true)
        : [];
    let sponsorIdx = 0;

    const buildBlock = () => {
        const chunks = [];
        allTickerMatches.forEach((match, idx) => {
            const isLive = match.status === 'live' || match.status === 'playing' || match.status === 'in-play';
            const isFinished = match.status === 'finished';
            const isMyMatch = favTeam && (match.teamA === favTeam || match.teamB === favTeam);
            const novelty = tickerEngine.recentUpdates.get(match.id);
            const catSlug = (match.category || "").toLowerCase().replace(/ª/g, 'a').replace(/\s+/g, '-');
            const scoreA = match.scoreA ?? 0;
            const scoreB = match.scoreB ?? 0;
            const winA = isFinished && scoreA > scoreB;
            const winB = isFinished && scoreB > scoreA;
            const leadA = isLive && scoreA > scoreB;
            const leadB = isLive && scoreB > scoreA;
            const courtRaw = match.court ? String(match.court).trim() : '';
            const courtLabel = courtRaw ? (/^pista/i.test(courtRaw) ? courtRaw.toUpperCase() : `PISTA ${courtRaw.toUpperCase()}`) : '';

            let statusHtml = "";
            if (novelty) {
                statusHtml = `<div class="ticker-status-novelty"><span class="dot"></span>${safeHtml(novelty.label)}</div>`;
            } else if (isLive) {
                statusHtml = `<div class="ticker-status-live"><span class="dot"></span>LIVE</div>`;
            } else if (isFinished) {
                statusHtml = `<div class="ticker-status-finished">FINAL</div>`;
            } else {
                statusHtml = `<div class="ticker-status-upcoming">${safeHtml(match.time || 'PRÓX.')}</div>`;
            }

            chunks.push(`
                <div class="ticker-card ticker-cat-${catSlug} ${isLive ? 'is-live' : ''} ${isFinished ? 'is-finished' : ''} ${isMyMatch ? 'is-my-match' : ''} ${novelty ? 'is-novelty' : ''}" data-ticker-match="${match.id}" onclick="navigateToMatch(${match.id})">
                    <div class="ticker-info">
                        <div class="ticker-meta-left">
                            <span class="ticker-cat-label tag-${catSlug}">${safeHtml(match.category)}</span>
                            ${courtLabel ? `<span class="ticker-court-chip">${safeHtml(courtLabel)}</span>` : ''}
                        </div>
                        ${statusHtml}
                    </div>
                    <div class="ticker-teams">
                        <div class="ticker-team-row ${winA ? 'winner' : ''} ${leadA ? 'leading' : ''}">
                            <span class="name">${safeHtml(match.teamA)}</span>
                            <span class="score">${scoreA}</span>
                        </div>
                        <div class="ticker-team-row ${winB ? 'winner' : ''} ${leadB ? 'leading' : ''}">
                            <span class="name">${safeHtml(match.teamB)}</span>
                            <span class="score">${scoreB}</span>
                        </div>
                    </div>
                </div>
            `);

            // Insertar un colaborador cada 3 resultados (estilo valla LED de pista central)
            if ((idx + 1) % 3 === 0 && activeCollaborators.length > 0) {
                const colab = activeCollaborators[sponsorIdx % activeCollaborators.length];
                sponsorIdx++;
                const colabName = safeHtml(colab.name || 'Partner Oficial');
                const colabLogo = colab.logo || '';
                const colabLink = typeof formatCollaboratorLink === 'function' ? formatCollaboratorLink(colab.url) : null;
                const innerHtml = `
                    <span class="tsc-label">PARTNER OFICIAL</span>
                    <div class="tsc-logo-wrap">
                        <img src="${colabLogo}" alt="${colabName}" onerror="this.closest('.ticker-sponsor-card').style.display='none'">
                    </div>
                    <div class="tsc-info">
                        <span class="tsc-name">${colabName}</span>
                        ${colabLink ? `<span class="tsc-url ${colabLink.isInstagram ? 'is-ig' : ''}"><i class="${colabLink.icon}"></i> ${safeHtml(colabLink.label)}</span>` : ''}
                    </div>
                `;
                if (colabLink) {
                    chunks.push(`
                        <a class="ticker-sponsor-card is-clickable" href="${safeHtml(colabLink.href)}" target="_blank" rel="noopener noreferrer" aria-label="${colabName}" title="Visitar ${colabName}">
                            ${innerHtml}
                        </a>
                    `);
                } else {
                    chunks.push(`
                        <div class="ticker-sponsor-card" aria-label="${colabName}" title="${colabName}">
                            ${innerHtml}
                        </div>
                    `);
                }
            }
        });
        return chunks.join('');
    };

    const singleBlock = buildBlock();
    tickerContainer.innerHTML = singleBlock + singleBlock;

    // Preservar posición de scroll para que no pegue saltos al actualizar Firebase
    if (viewport && prevScrollLeft > 0) {
        const half = tickerContainer.scrollWidth / 2;
        viewport.scrollLeft = half > 0 ? (prevScrollLeft % half) : 0;
    }
}

// Navigate to match or open interactive Match Detail Sheet when clicked
function navigateToMatch(matchId, forceTab = false) {
    const match = (tournamentData.matches || []).find(m => m.id === matchId);
    if (!match) return;

    // En móvil y escritorio abrimos la Ficha Pro del Partido con acciones rápidas (salvo forceTab)
    if (!forceTab && typeof window.openMatchDetailSheet === 'function' && document.getElementById('match-detail-sheet')) {
        window.openMatchDetailSheet(matchId);
        return;
    }

    const isPlayoff = match.stage && match.stage !== 'group';
    if (isPlayoff) {
        activePlayoffCat = match.category;
        switchDashboardTab('playoffs');
        return;
    }

    activeMatchesCat = match.category;
    switchDashboardTab('matches');

    // Highlight the match
    setTimeout(() => {
        const matchCard = document.querySelector(`[data-match-id="${matchId}"]`);
        if (matchCard) {
            matchCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            matchCard.classList.add('match-spotlight-pulse');
            setTimeout(() => matchCard.classList.remove('match-spotlight-pulse'), 2200);
        }
    }, 120);
}

// Update header stats
function updateHeaderStats() {
    // Total matches played
    const totalPlayed = tournamentData.matches.filter(m => m.status === 'finished').length;
    const totalMatchesEl = document.getElementById('totalMatches');
    if (totalMatchesEl) totalMatchesEl.textContent = totalPlayed;

    // Live matches
    const liveCount = tournamentData.matches.filter(m => m.status === 'live' || m.status === 'in-play' || m.status === 'playing').length;
    const liveMatchesEl = document.getElementById('liveMatches');
    if (liveMatchesEl) liveMatchesEl.textContent = liveCount;

    // Pending matches (Partidos Pendientes)
    const pendingCount = tournamentData.matches.filter(m => m.status === 'pending').length;

    const nextMatchEl = document.getElementById('nextMatch');
    if (nextMatchEl) {
        nextMatchEl.textContent = pendingCount;
    }
}

// Live Match Feed
function toggleLiveFeed() {
    const panel = document.getElementById('liveFeedPanel');
    if (!panel) return;

    const isVisible = panel.style.display !== 'none';
    panel.style.display = isVisible ? 'none' : 'block';

    if (!isVisible) {
        renderLiveFeed();
    }
}

// Render live feed panel
function renderLiveFeed() {
    const container = document.getElementById('liveFeedContent');
    const panel = document.getElementById('liveFeedPanel');
    if (!container || !panel) return;

    const liveMatches = tournamentData.matches.filter(m =>
        m.status === 'live' || m.status === 'in-play' || m.status === 'playing'
    );

    if (liveMatches.length === 0) {
        panel.style.display = 'none';
        return;
    }

    panel.style.display = 'block';

    container.innerHTML = liveMatches.map(match => {
        const catSlug = (match.category || "").toLowerCase().replace(/[ªº]/g, 'a').replace(/\s+/g, '-');
        const catClass = `cat-accent-${catSlug}`;
        const stageLabel = (match.stage === 'group' ? `G${match.group}` : match.stage).toUpperCase();

        return `
            <div class="live-match-premium card-cat-${catSlug}" onclick="navigateToMatch(${match.id})">
                <div class="live-match-top">
                    <div class="live-match-cat">
                         <span class="cat-badge ${catClass}">${match.category}</span>
                         <span class="cat-badge" style="background:#f3f4f6; color:#111111; border:1px solid rgba(0,0,0,0.1);">${stageLabel}</span>
                    </div>
                    <div class="match-court-tag">
                        <i class="fas fa-satellite-dish"></i> ${match.court}
                    </div>
                </div>
                
                <div class="elite-scoreboard">
                    <div class="elite-score-row">
                        <span class="elite-player-name">${match.teamA}</span>
                        <div class="elite-score-led">${match.scoreA ?? 0}</div>
                    </div>
                    <div class="elite-score-row">
                        <span class="elite-player-name">${match.teamB}</span>
                        <div class="elite-score-led">${match.scoreB ?? 0}</div>
                    </div>
                </div>

                <div class="elite-footer">
                    <div class="live-signal">
                        <div class="signal-dot"></div> SEÑAL EN VIVO
                    </div>
                    <div class="match-time-tag">${match.time || ''}</div>
                </div>
            </div>
        `;
    }).join('');
}

// --- CORE LOGIC: MOTOR MATEMÁTICO "RELOJ SUIZO" & AUDITORÍA TRANSPARENTE DE DESEMPATES ---

function isPlaceholderTeamName(name) {
    if (!name || typeof name !== 'string') return true;
    const s = name.trim();
    if (!s) return true;
    return /^(TBD\b|Ganador\s+|Perdedor\s+|\d+º\s*Grupo\s+|Mejor\s*3º|3º\s*Mejor)/i.test(s);
}
window.isPlaceholderTeamName = isPlaceholderTeamName;

function getStandings(category, group, options = {}) {
    window.getStandings = getStandings; // Exponer para Chatbot y TV
    const includeLive = options && options.includeLive === true;
    const matches = (tournamentData.matches || []).filter(m =>
        m.category === category &&
        m.group === group &&
        (!m.stage || m.stage === 'group')
    );
    const stats = {};

    matches.forEach(m => {
        [m.teamA, m.teamB].forEach(team => {
            if (!team) return;
            if (!stats[team]) {
                stats[team] = {
                    name: team,
                    played: 0,
                    won: 0,
                    tied: 0,
                    lost: 0,
                    points: 0,
                    gf: 0,
                    ga: 0,
                    diff: 0,
                    totalScheduled: 0,
                    remaining: 0,
                    maxPoints: 0,
                    liveMatch: null
                };
            }
            stats[team].totalScheduled++;
        });
    });

    matches.forEach(m => {
        const isFin = m.status === 'finished';
        const isLive = m.status === 'live' || m.status === 'playing' || m.status === 'in-play';

        if (isLive && stats[m.teamA] && stats[m.teamB]) {
            const lA = parseInt(m.scoreA, 10) || 0;
            const lB = parseInt(m.scoreB, 10) || 0;
            stats[m.teamA].liveMatch = { id: m.id, rival: m.teamB, myScore: lA, rivalScore: lB, court: m.court, time: m.time };
            stats[m.teamB].liveMatch = { id: m.id, rival: m.teamA, myScore: lB, rivalScore: lA, court: m.court, time: m.time };
        }

        if (isFin || (includeLive && isLive)) {
            if (!stats[m.teamA] || !stats[m.teamB]) return;
            stats[m.teamA].played++;
            stats[m.teamB].played++;

            const sA = parseInt(m.scoreA, 10) || 0;
            const sB = parseInt(m.scoreB, 10) || 0;

            stats[m.teamA].gf += sA;
            stats[m.teamA].ga += sB;
            stats[m.teamA].diff = stats[m.teamA].gf - stats[m.teamA].ga;

            stats[m.teamB].gf += sB;
            stats[m.teamB].ga += sA;
            stats[m.teamB].diff = stats[m.teamB].gf - stats[m.teamB].ga;

            if (sA > sB || (sA === sB && m.tiebreakWinner === 'A')) {
                stats[m.teamA].points += 3;
                stats[m.teamA].won++;
                stats[m.teamB].lost++;
            } else if (sB > sA || (sA === sB && m.tiebreakWinner === 'B')) {
                stats[m.teamB].points += 3;
                stats[m.teamB].won++;
                stats[m.teamA].lost++;
            } else {
                stats[m.teamA].points += 1;
                stats[m.teamB].points += 1;
                stats[m.teamA].tied++;
                stats[m.teamB].tied++;
            }
        }
    });

    const teamList = Object.values(stats);
    teamList.forEach(t => {
        t.remaining = Math.max(0, t.totalScheduled - t.played);
        t.maxPoints = t.points + (t.remaining * 3);
    });

    // Orden oficial según normativa:
    // 1º Puntos -> 2º Diferencia de juegos -> 3º Enfrentamiento directo (mini-tabla en empates múltiples) -> 4º Juegos a favor -> 5º Sorteo
    const tieGroups = {};
    teamList.forEach(t => {
        const key = `${t.points}|${t.diff}`;
        if (!tieGroups[key]) tieGroups[key] = [];
        tieGroups[key].push(t.name);
    });

    const miniTable = {};
    Object.values(tieGroups).forEach(tiedNames => {
        if (tiedNames.length < 2) return;
        const nameSet = new Set(tiedNames);
        tiedNames.forEach(n => { miniTable[n] = { pts: 0, diff: 0, gf: 0, played: 0, isComplete: false, tiedCount: tiedNames.length }; });
        matches.forEach(m => {
            const countThis = m.status === 'finished' || (includeLive && (m.status === 'live' || m.status === 'playing' || m.status === 'in-play'));
            if (!countThis) return;
            if (!nameSet.has(m.teamA) || !nameSet.has(m.teamB)) return;
            const sA = parseInt(m.scoreA, 10) || 0;
            const sB = parseInt(m.scoreB, 10) || 0;
            miniTable[m.teamA].played++;
            miniTable[m.teamB].played++;
            miniTable[m.teamA].gf += sA;
            miniTable[m.teamA].diff += (sA - sB);
            miniTable[m.teamB].gf += sB;
            miniTable[m.teamB].diff += (sB - sA);
            if (sA > sB || (sA === sB && m.tiebreakWinner === 'A')) miniTable[m.teamA].pts += 3;
            else if (sB > sA || (sA === sB && m.tiebreakWinner === 'B')) miniTable[m.teamB].pts += 3;
            else { miniTable[m.teamA].pts += 1; miniTable[m.teamB].pts += 1; }
        });
        // En grupos incompletos (ej. 6 parejas a 3 rondas), la mini-tabla H2H SOLO es justa y aplicable
        // si TODAS las parejas empatadas se han enfrentado entre sí (cada una con N-1 duelos directos).
        const expectedDirectMatches = tiedNames.length - 1;
        const isCompleteH2H = tiedNames.every(n => miniTable[n].played >= expectedDirectMatches);
        tiedNames.forEach(n => { miniTable[n].isComplete = isCompleteH2H; });
    });

    teamList.forEach(t => {
        t.h2h = miniTable[t.name] || null;
    });

    return teamList.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.diff !== a.diff) return b.diff - a.diff;

        // 3º Enfrentamiento directo / mini-tabla entre empatados a Puntos y Diferencia
        // Solo se aplica si todas las parejas empatadas se han enfrentado entre sí (evita sesgos en grupos de 6 a 3 rondas)
        const mA = miniTable[a.name];
        const mB = miniTable[b.name];
        if (mA && mB && mA.isComplete && mB.isComplete) {
            if (mB.pts !== mA.pts) return mB.pts - mA.pts;
            if (mB.diff !== mA.diff) return mB.diff - mA.diff;
            if (mB.gf !== mA.gf) return mB.gf - mA.gf;
        }

        // 4º Juegos a favor totales en el grupo
        if (b.gf !== a.gf) return b.gf - a.gf;

        // 5º Priorizar a quien ya haya disputado partidos sobre quien aún lleve 0 PJ
        if (b.played !== a.played) return b.played - a.played;
        return a.name.localeCompare(b.name);
    });
}

// Analizador transparente de empates por grupo: explica exactamente qué criterio coloca a cada pareja delante
function analyzeGroupTiebreakers(category, group, qualLimit = 2) {
    const standings = getStandings(category, group);
    const matches = (tournamentData.matches || []).filter(m =>
        m.category === category &&
        m.group === group &&
        (!m.stage || m.stage === 'group')
    );
    const finishedCount = matches.filter(m => m.status === 'finished').length;
    const isGroupClosed = matches.length > 0 && finishedCount === matches.length;

    if (finishedCount === 0) return [];

    // Agrupar bloques de parejas con los mismos puntos (cuando al menos una ya ha jugado)
    const pointBuckets = new Map();
    standings.forEach((team, idx) => {
        const rank = idx + 1;
        if (!pointBuckets.has(team.points)) pointBuckets.set(team.points, []);
        pointBuckets.get(team.points).push({ ...team, rank });
    });

    const findDirectMatch = (team1, team2) => {
        return matches.find(m =>
            (m.teamA === team1 && m.teamB === team2) ||
            (m.teamA === team2 && m.teamB === team1)
        );
    };

    const tieReports = [];
    pointBuckets.forEach((tiedTeams, pts) => {
        if (tiedTeams.length < 2) return;
        // No reportar empate irrelevante de parejas que aún no han debutado (0 PJ todas)
        if (tiedTeams.every(t => t.played === 0)) return;

        const ranks = tiedTeams.map(t => t.rank);
        const minRank = Math.min(...ranks);
        const maxRank = Math.max(...ranks);
        const impactsCut = minRank <= qualLimit;
        const crossesCutLine = minRank <= qualLimit && maxRank > qualLimit;

        // Calcular mini-tabla H2H específica entre todas las parejas empatadas a estos puntos (para transparencia en triples empates)
        const tiedSet = new Set(tiedTeams.map(t => t.name));
        const h2hAmongTied = {};
        tiedTeams.forEach(t => { h2hAmongTied[t.name] = { pts: 0, diff: 0, gf: 0, played: 0 }; });
        matches.forEach(m => {
            if (m.status !== 'finished') return;
            if (!tiedSet.has(m.teamA) || !tiedSet.has(m.teamB)) return;
            const sA = parseInt(m.scoreA, 10) || 0;
            const sB = parseInt(m.scoreB, 10) || 0;
            h2hAmongTied[m.teamA].played++;
            h2hAmongTied[m.teamB].played++;
            h2hAmongTied[m.teamA].gf += sA;
            h2hAmongTied[m.teamA].diff += (sA - sB);
            h2hAmongTied[m.teamB].gf += sB;
            h2hAmongTied[m.teamB].diff += (sB - sA);
            if (sA > sB || (sA === sB && m.tiebreakWinner === 'A')) h2hAmongTied[m.teamA].pts += 3;
            else if (sB > sA || (sA === sB && m.tiebreakWinner === 'B')) h2hAmongTied[m.teamB].pts += 3;
            else { h2hAmongTied[m.teamA].pts += 1; h2hAmongTied[m.teamB].pts += 1; }
        });

        const explanations = [];
        for (let i = 0; i < tiedTeams.length - 1; i++) {
            const above = tiedTeams[i];
            const below = tiedTeams[i + 1];
            const fmtDiff = (d) => (d > 0 ? `+${d}` : `${d}`);
            let stepNum = 2;
            let stepTitle = '2º Criterio · Diferencia de Juegos';
            let detail = '';
            let isAbsoluteTie = false;

            if (above.diff !== below.diff) {
                stepNum = 2;
                stepTitle = '2º Criterio · Diferencia de Juegos (GF − GC)';
                detail = `${above.name} tiene ${fmtDiff(above.diff)} (${above.gf} GF − ${above.ga} GC) frente a ${fmtDiff(below.diff)} (${below.gf} GF − ${below.ga} GC) de ${below.name}.`;
            } else {
                // Empatan también en Diferencia de juegos general -> Criterio 3º Enfrentamiento directo / mini-tabla
                const dm = findDirectMatch(above.name, below.name);
                const hA = above.h2h;
                const hB = below.h2h;
                const h2hIsComplete = Boolean(hA && hB && hA.isComplete && hB.isComplete);
                const resolvedByH2H = h2hIsComplete && (hA.pts !== hB.pts || hA.diff !== hB.diff || hA.gf !== hB.gf);

                if (resolvedByH2H) {
                    stepNum = 3;
                    if (hA.tiedCount === 2 && dm && dm.status === 'finished') {
                        const s1 = dm.teamA === above.name ? (parseInt(dm.scoreA, 10) || 0) : (parseInt(dm.scoreB, 10) || 0);
                        const s2 = dm.teamA === above.name ? (parseInt(dm.scoreB, 10) || 0) : (parseInt(dm.scoreA, 10) || 0);
                        const tbNote = (s1 === s2 && dm.tiebreakWinner) ? ' (por tanto del juego en curso al sonar bocina)' : '';
                        stepTitle = '3º Criterio · Enfrentamiento Directo';
                        detail = `Empatados a ${pts} pts y ${fmtDiff(above.diff)} dif. ${above.name} ganó ${s1} - ${s2}${tbNote} a ${below.name} en su duelo directo.`;
                    } else {
                        stepTitle = '3º Criterio · Mini-tabla Directa (Triple Empate)';
                        detail = `Empatados a ${pts} pts y ${fmtDiff(above.diff)} dif. En los duelos directos entre todas las empatadas: ${above.name} (${hA.pts} pts, ${fmtDiff(hA.diff)} dif, ${hA.gf} GF) supera a ${below.name} (${hB.pts} pts, ${fmtDiff(hB.diff)} dif, ${hB.gf} GF).`;
                    }
                } else if (above.gf !== below.gf) {
                    stepNum = 4;
                    stepTitle = '4º Criterio · Mayor nº de Juegos a Favor (GF)';
                    let h2hReasonNote = ' (igualdad en duelos directos)';
                    if (!h2hIsComplete) {
                        if (hA && hA.tiedCount >= 3) {
                            h2hReasonNote = ' (no todas las empatadas se han enfrentado entre sí; no se aplica mini-tabla parcial)';
                        } else if (!dm) {
                            h2hReasonNote = ' (no se enfrentan entre sí en esta liguilla de 3 rondas)';
                        } else if (dm.status !== 'finished') {
                            h2hReasonNote = ' (su duelo directo aún está pendiente)';
                        }
                    }
                    detail = `Empatados a ${pts} pts y ${fmtDiff(above.diff)} dif${h2hReasonNote}. ${above.name} suma ${above.gf} juegos a favor frente a ${below.gf} GF de ${below.name}.`;
                } else {
                    stepNum = 5;
                    isAbsoluteTie = true;
                    if (!isGroupClosed) {
                        stepTitle = 'Igualdad Técnica Provisional';
                        detail = `${above.name} y ${below.name} están idénticos (${pts} pts, ${fmtDiff(above.diff)} dif, ${above.gf} GF). Se definirá con los partidos pendientes del grupo.`;
                    } else {
                        stepTitle = '5º Criterio · Sorteo Técnico (Empate Absoluto)';
                        detail = `Igualdad total entre ${above.name} y ${below.name} (${pts} pts, ${fmtDiff(above.diff)} dif, ${h2hIsComplete ? 'duelo directo' : 'sin duelo directo completo'} y ${above.gf} GF). Decide sorteo técnico de Organización.`;
                    }
                }
            }

            explanations.push({
                aboveRank: above.rank,
                belowRank: below.rank,
                aboveName: above.name,
                belowName: below.name,
                stepNum,
                stepTitle,
                detail,
                isAbsoluteTie
            });
        }

        tieReports.push({
            category,
            group,
            points: pts,
            minRank,
            maxRank,
            impactsCut,
            crossesCutLine,
            isTripleOrMore: tiedTeams.length >= 3,
            teams: tiedTeams.map(t => ({
                rank: t.rank,
                name: t.name,
                points: t.points,
                diff: t.diff,
                gf: t.gf,
                ga: t.ga,
                played: t.played,
                h2h: h2hAmongTied[t.name]
            })),
            explanations
        });
    });

    return tieReports;
}
window.analyzeGroupTiebreakers = analyzeGroupTiebreakers;

// Radiografía matemática en vivo de toda una categoría: quién está clasificado (matemático vs provisional), a qué cruce va y por qué
function getCategoryQualificationReport(category) {
    const catGroupMatches = (tournamentData.matches || []).filter(
        m => m.category === category && (!m.stage || m.stage === 'group')
    );
    const groups = [...new Set(catGroupMatches.map(m => m.group).filter(Boolean))].sort();
    const quarters = (tournamentData.matches || []).filter(m => m.category === category && m.stage === 'quarter');
    const semis = (tournamentData.matches || []).filter(m => m.category === category && m.stage === 'semi');
    const final = (tournamentData.matches || []).find(m => m.category === category && m.stage === 'final');

    const numGroups = groups.length;
    const directQualLimit = numGroups === 1 ? (semis.length === 2 ? 4 : 2) : 2;
    const hasBestThirds = (quarters.length === 4 && numGroups === 3);

    // Determinar a qué partido del cuadro va cada posición directa de grupo
    const getDirectTargetLabel = (grp, rank) => {
        if (quarters.length === 4 && numGroups === 4) {
            const map4 = { 'A|1': 'Cuartos 1', 'D|2': 'Cuartos 1', 'B|1': 'Cuartos 2', 'C|2': 'Cuartos 2', 'C|1': 'Cuartos 3', 'B|2': 'Cuartos 3', 'D|1': 'Cuartos 4', 'A|2': 'Cuartos 4' };
            return map4[`${grp}|${rank}`] || '';
        }
        if (quarters.length === 4 && numGroups === 3) {
            const map3 = { 'A|1': 'Cuartos 1', 'B|2': 'Cuartos 2', 'C|2': 'Cuartos 2', 'B|1': 'Cuartos 3', 'C|1': 'Cuartos 4', 'A|2': 'Cuartos 4' };
            if (rank === 3) return 'Ranking Mejores 3º';
            return map3[`${grp}|${rank}`] || '';
        }
        if (semis.length === 2 && numGroups === 2) {
            const map2 = { 'A|1': 'Semi 1', 'B|2': 'Semi 1', 'B|1': 'Semi 2', 'A|2': 'Semi 2' };
            return map2[`${grp}|${rank}`] || '';
        }
        if (semis.length === 2 && numGroups === 1) {
            const map1 = { 'A|1': 'Semi 1', 'A|4': 'Semi 1', 'A|2': 'Semi 2', 'A|3': 'Semi 2' };
            return map1[`${grp}|${rank}`] || '';
        }
        if (!semis.length && final && numGroups === 1) {
            return rank <= 2 ? 'Gran Final' : '';
        }
        return '';
    };

    const groupReports = {};
    groups.forEach(g => {
        const gMatches = catGroupMatches.filter(m => m.group === g);
        const totalMatches = gMatches.length;
        const finishedMatches = gMatches.filter(m => m.status === 'finished').length;
        const liveMatches = gMatches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play').length;
        const pendingMatches = totalMatches - finishedMatches - liveMatches;
        const isClosed = totalMatches > 0 && finishedMatches === totalMatches;
        const isStarted = finishedMatches > 0 || liveMatches > 0;

        const standings = getStandings(category, g);
        const liveProjectedStandings = liveMatches > 0 ? getStandings(category, g, { includeLive: true }) : standings;
        const cutPoints = standings[directQualLimit - 1] ? standings[directQualLimit - 1].points : 0;

        // Mapear si un equipo está implicado en algún empate a puntos
        const ties = analyzeGroupTiebreakers(category, g, hasBestThirds ? 3 : directQualLimit);
        const tieByTeam = {};
        ties.forEach(tr => {
            tr.teams.forEach(tt => {
                tieByTeam[tt.name] = tr;
            });
        });

        const enrichedStandings = standings.map((team, idx) => {
            const rank = idx + 1;
            const others = standings.filter(o => o.name !== team.name);
            // ¿Cuántos rivales podrían alcanzar o superar sus puntos actuales ganando todo lo que les queda?
            const rivalsWhoCanReachOrBeat = others.filter(o => o.maxPoints >= team.points).length;
            const rivalsWhoCanStrictlyBeat = others.filter(o => o.maxPoints > team.points).length;
            const mathematicallyTopCut = (isClosed && rank <= directQualLimit) ||
                (team.played > 0 && rivalsWhoCanReachOrBeat < directQualLimit);
            const exactRankLocked = isClosed || (team.played > 0 && rivalsWhoCanReachOrBeat === rank - 1 && others.filter(o => o.points > team.points).length === rank - 1);

            // Comprobar si lleva 0 PJ y está empatado a 0 con otros sin debutar (evitar falsos clasificados alfabéticos)
            const tiedUnplayedPeers = standings.filter(o => o.played === 0 && o.points === 0 && o.diff === 0);
            const isUndecidedUnplayedSlot = !isClosed && team.played === 0 && tiedUnplayedPeers.length > 1 && (standings.length - tiedUnplayedPeers.length) < rank;

            let qualStatus = 'contender'; // 'locked' | 'provisional' | 'best3_candidate' | 'unplayed' | 'contender' | 'eliminated'
            if (rank <= directQualLimit) {
                if (mathematicallyTopCut) {
                    qualStatus = 'locked';
                } else if (isUndecidedUnplayedSlot && !team.liveMatch) {
                    qualStatus = 'unplayed';
                } else if (isStarted && (team.played > 0 || team.liveMatch)) {
                    qualStatus = 'provisional';
                } else {
                    qualStatus = 'unplayed';
                }
            } else if (hasBestThirds && rank === 3 && (team.played > 0 || isClosed)) {
                qualStatus = 'best3_candidate';
            } else {
                // Fuera de plazas directas: comprobar si matemáticamente ya está eliminado
                const canStillReachCut = !isClosed && team.maxPoints >= cutPoints && rivalsWhoCanStrictlyBeat < standings.length;
                // Más preciso: ¿cuántos rivales YA tienen más puntos actuales que el máximo posible de este equipo?
                const rivalsAlreadyUnreachable = others.filter(o => o.points > team.maxPoints).length;
                const effectiveCut = hasBestThirds ? 3 : directQualLimit;
                if (isClosed || rivalsAlreadyUnreachable >= effectiveCut) {
                    qualStatus = 'eliminated';
                } else if (!isStarted && team.played === 0) {
                    qualStatus = 'unplayed';
                } else {
                    qualStatus = canStillReachCut ? 'contender' : 'eliminated';
                }
            }

            const liveRankIdx = liveProjectedStandings.findIndex(x => x.name === team.name);

            return {
                ...team,
                rank,
                liveProjectedRank: liveRankIdx !== -1 ? liveRankIdx + 1 : rank,
                qualStatus,
                exactRankLocked,
                targetSlot: getDirectTargetLabel(g, rank),
                tieInfo: tieByTeam[team.name] || null
            };
        });

        groupReports[g] = {
            group: g,
            qualLimit: directQualLimit,
            totalMatches,
            finishedMatches,
            liveMatches,
            pendingMatches,
            isClosed,
            isStarted,
            standings: enrichedStandings,
            liveProjectedStandings,
            ties
        };
    });

    // Ranking transparente de Mejores 3º (si aplica: 3 grupos -> 4 cuartos)
    let bestThirdsReport = null;
    if (hasBestThirds) {
        const allGroupsClosed = groups.every(g => groupReports[g] && groupReports[g].isClosed);
        const thirds = [];
        groups.forEach(g => {
            const gr = groupReports[g];
            if (gr && gr.standings.length >= 3) {
                const t3 = gr.standings[2];
                thirds.push({
                    ...t3,
                    group: g,
                    hasData: gr.finishedMatches > 0 && t3.played > 0,
                    groupClosed: gr.isClosed
                });
            }
        });

        thirds.sort((a, b) => {
            if (b.points !== a.points) return b.points - a.points;
            if (b.diff !== a.diff) return b.diff - a.diff;
            if (b.gf !== a.gf) return b.gf - a.gf;
            if (b.won !== a.won) return b.won - a.won;
            return a.name.localeCompare(b.name);
        });

        let slotQ1 = thirds[0] || null;
        let slotQ3 = thirds[1] || null;
        let antiRematchSwapped = false;

        if (slotQ1 && slotQ3) {
            const currentConflicts = (slotQ1.group === 'A' ? 1 : 0) + (slotQ3.group === 'B' ? 1 : 0);
            const swapConflicts = (slotQ3.group === 'A' ? 1 : 0) + (slotQ1.group === 'B' ? 1 : 0);
            if (swapConflicts < currentConflicts) {
                [slotQ1, slotQ3] = [slotQ3, slotQ1];
                antiRematchSwapped = true;
            }
        }

        bestThirdsReport = {
            allGroupsClosed,
            antiRematchSwapped,
            ranking: thirds.map((t, i) => ({
                ...t,
                thirdRank: i + 1,
                qualifies: i < 2 && t.hasData,
                qualStatus: i < 2 ? (t.hasData ? (allGroupsClosed ? 'locked' : 'provisional') : 'unplayed') : (allGroupsClosed ? 'eliminated' : 'contender'),
                assignedQuarter: (t === slotQ1 && i < 2) ? 'Cuartos 1 (vs 1º G.A)' : ((t === slotQ3 && i < 2) ? 'Cuartos 3 (vs 1º G.B)' : 'Fuera de corte')
            })),
            slotQ1,
            slotQ3
        };
    }

    const totalCatGroupMatches = catGroupMatches.length;
    const finishedCatGroupMatches = catGroupMatches.filter(m => m.status === 'finished').length;
    const liveCatGroupMatches = catGroupMatches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play').length;

    return {
        category,
        groups,
        numGroups,
        directQualLimit,
        hasBestThirds,
        totalGroupMatches: totalCatGroupMatches,
        finishedGroupMatches: finishedCatGroupMatches,
        liveGroupMatches: liveCatGroupMatches,
        allGroupsClosed: totalCatGroupMatches > 0 && finishedCatGroupMatches === totalCatGroupMatches,
        anyGroupStarted: finishedCatGroupMatches > 0 || liveCatGroupMatches > 0,
        groupReports,
        bestThirdsReport
    };
}
window.getCategoryQualificationReport = getCategoryQualificationReport;

function updatePlayoffCalculations() {
    if (!tournamentData || !Array.isArray(tournamentData.categories) || !Array.isArray(tournamentData.matches)) return;

    tournamentData.categories.forEach(cat => {
        const report = getCategoryQualificationReport(cat);
        const groups = report.groups;

        const quarters = tournamentData.matches.filter(m => m.category === cat && m.stage === 'quarter');
        const semis = tournamentData.matches.filter(m => m.category === cat && m.stage === 'semi');
        const final = tournamentData.matches.find(m => m.category === cat && m.stage === 'final');

        // Resolver clasificado de grupo con máxima precisión (nunca mete alfabéticos con 0 PJ, pero proyecta en vivo)
        const resolveGroupSeed = (group, pos) => {
            const seedLabel = `${pos}º G.${group}`;
            const placeholder = `${pos}º Grupo ${group}`;
            const gr = report.groupReports[group];
            if (!gr || !gr.isStarted) {
                return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
            }

            const team = gr.standings[pos - 1];
            if (!team) {
                return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
            }

            // Si ya jugó partidos oficiales (o el grupo terminó), entra directamente en la llave con su estado real
            if (team.qualStatus === 'locked' || team.qualStatus === 'provisional') {
                let liveNote = '';
                if (team.liveMatch) {
                    liveNote = `En pista: ${team.liveMatch.myScore}-${team.liveMatch.rivalScore}`;
                }
                return {
                    name: team.name,
                    seedLabel,
                    state: team.qualStatus === 'locked' ? 'confirmed' : 'provisional',
                    isPlaceholder: false,
                    projected: liveNote,
                    statsSummary: `${team.points} pts · ${team.diff >= 0 ? '+' + team.diff : team.diff} dif`
                };
            }

            // Si aún lleva 0 PJ oficiales pero hay un partido EN JUEGO en ese grupo, mostrar quién lidera virtualmente en pista
            if (gr.liveMatches > 0 && gr.liveProjectedStandings[pos - 1]) {
                const liveCand = gr.liveProjectedStandings[pos - 1];
                if (liveCand && liveCand.played > 0) {
                    return {
                        name: placeholder,
                        seedLabel,
                        state: 'live_projected',
                        isPlaceholder: true,
                        projected: `${liveCand.name} (${liveCand.points} pts virtual en juego)`
                    };
                }
            }

            return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
        };

        // Resolver ganador de una eliminatoria previa (Cuartos -> Semis, Semis -> Final) en tiempo real
        const resolveStageWinner = (stageMatchName, shortSeed) => {
            const m = tournamentData.matches.find(match => match.category === cat && match.matchName === stageMatchName);
            const placeholder = `Ganador ${stageMatchName}`;
            const seedLabel = shortSeed || placeholder;
            if (!m) {
                return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
            }

            const sA = parseInt(m.scoreA, 10) || 0;
            const sB = parseInt(m.scoreB, 10) || 0;

            if (m.status === 'finished') {
                if (sA > sB || (sA === sB && m.tiebreakWinner === 'A')) {
                    return { name: m.teamA, seedLabel, state: 'confirmed', isPlaceholder: isPlaceholderTeamName(m.teamA), projected: '', fromScore: `${sA}-${sB}` };
                }
                if (sB > sA || (sA === sB && m.tiebreakWinner === 'B')) {
                    return { name: m.teamB, seedLabel, state: 'confirmed', isPlaceholder: isPlaceholderTeamName(m.teamB), projected: '', fromScore: `${sB}-${sA}` };
                }
            }

            // Si la eliminatoria previa está EN JUEGO ahora mismo, proyectar en vivo quién va por delante en la siguiente ronda
            if (m.status === 'live' || m.status === 'playing' || m.status === 'in-play') {
                if (sA > sB && !isPlaceholderTeamName(m.teamA)) {
                    return { name: placeholder, seedLabel, state: 'live_projected', isPlaceholder: true, projected: `${m.teamA} gana ${sA}-${sB} en pista` };
                }
                if (sB > sA && !isPlaceholderTeamName(m.teamB)) {
                    return { name: placeholder, seedLabel, state: 'live_projected', isPlaceholder: true, projected: `${m.teamB} gana ${sB}-${sA} en pista` };
                }
                if (!isPlaceholderTeamName(m.teamA) && !isPlaceholderTeamName(m.teamB)) {
                    return { name: placeholder, seedLabel, state: 'live_projected', isPlaceholder: true, projected: `En juego ${sA}-${sB} (${m.court || 'Pista'})` };
                }
            }

            return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
        };

        // Asignación inteligente lado por lado (teamA y teamB independientes):
        // Actualiza SIEMPRE en 'pending', y TAMBIÉN en 'live' si ese lado tenía un placeholder ("Ganador Semi 2") o si el partido va 0-0
        const assignMatchSlots = (matchObj, resA, resB) => {
            if (!matchObj) return;

            matchObj.seedLabelA = resA.seedLabel || '';
            matchObj.seedLabelB = resB.seedLabel || '';
            matchObj.qualStateA = resA.state || 'waiting';
            matchObj.qualStateB = resB.state || 'waiting';
            matchObj.projectedA = resA.projected || '';
            matchObj.projectedB = resB.projected || '';

            if (matchObj.status === 'finished') return;

            const curScoreA = parseInt(matchObj.scoreA, 10) || 0;
            const curScoreB = parseInt(matchObj.scoreB, 10) || 0;
            const isZeroZeroLive = matchObj.status === 'live' && curScoreA === 0 && curScoreB === 0;

            // Lado A
            if (!matchObj.lockedTeamA) {
                if (matchObj.status === 'pending') {
                    matchObj.teamA = resA.name;
                } else if (matchObj.status === 'live') {
                    if ((isPlaceholderTeamName(matchObj.teamA) && !resA.isPlaceholder) || (isZeroZeroLive && !resA.isPlaceholder)) {
                        matchObj.teamA = resA.name;
                    }
                }
            }

            // Lado B
            if (!matchObj.lockedTeamB) {
                if (matchObj.status === 'pending') {
                    matchObj.teamB = resB.name;
                } else if (matchObj.status === 'live') {
                    if ((isPlaceholderTeamName(matchObj.teamB) && !resB.isPlaceholder) || (isZeroZeroLive && !resB.isPlaceholder)) {
                        matchObj.teamB = resB.name;
                    }
                }
            }
        };

        if (quarters.length === 4) {
            if (groups.length === 4) {
                assignMatchSlots(quarters[0], resolveGroupSeed('A', 1), resolveGroupSeed('D', 2));
                assignMatchSlots(quarters[1], resolveGroupSeed('B', 1), resolveGroupSeed('C', 2));
                assignMatchSlots(quarters[2], resolveGroupSeed('C', 1), resolveGroupSeed('B', 2));
                assignMatchSlots(quarters[3], resolveGroupSeed('D', 1), resolveGroupSeed('A', 2));
            } else if (groups.length === 3 && report.bestThirdsReport) {
                const btr = report.bestThirdsReport;
                const resolveThirdSlot = (tObj, idxNum) => {
                    const seedLabel = `Mejor 3º #${idxNum}`;
                    const placeholder = tObj ? `3º Grupo ${tObj.group}` : `Mejor 3º #${idxNum}`;
                    if (!tObj || !tObj.hasData) {
                        return { name: placeholder, seedLabel, state: 'waiting', isPlaceholder: true, projected: '' };
                    }
                    return {
                        name: tObj.name,
                        seedLabel: `3º G.${tObj.group}`,
                        state: btr.allGroupsClosed ? 'confirmed' : 'provisional',
                        isPlaceholder: false,
                        projected: ''
                    };
                };

                assignMatchSlots(quarters[0], resolveGroupSeed('A', 1), resolveThirdSlot(btr.slotQ1, 1));
                assignMatchSlots(quarters[1], resolveGroupSeed('B', 2), resolveGroupSeed('C', 2));
                assignMatchSlots(quarters[2], resolveGroupSeed('B', 1), resolveThirdSlot(btr.slotQ3, 2));
                assignMatchSlots(quarters[3], resolveGroupSeed('C', 1), resolveGroupSeed('A', 2));
            }
        }

        if (semis.length === 2) {
            if (quarters.length === 4) {
                assignMatchSlots(semis[0], resolveStageWinner('Cuartos 1', 'Gan. C1'), resolveStageWinner('Cuartos 2', 'Gan. C2'));
                assignMatchSlots(semis[1], resolveStageWinner('Cuartos 3', 'Gan. C3'), resolveStageWinner('Cuartos 4', 'Gan. C4'));
            } else if (groups.length === 2) {
                assignMatchSlots(semis[0], resolveGroupSeed('A', 1), resolveGroupSeed('B', 2));
                assignMatchSlots(semis[1], resolveGroupSeed('B', 1), resolveGroupSeed('A', 2));
            } else if (groups.length === 1) {
                assignMatchSlots(semis[0], resolveGroupSeed('A', 1), resolveGroupSeed('A', 4));
                assignMatchSlots(semis[1], resolveGroupSeed('A', 2), resolveGroupSeed('A', 3));
            }
        }

        if (final) {
            if (semis.length === 2) {
                assignMatchSlots(final, resolveStageWinner('Semi 1', 'Gan. Semi 1'), resolveStageWinner('Semi 2', 'Gan. Semi 2'));
            } else if (groups.length === 1 && !semis.length) {
                assignMatchSlots(final, resolveGroupSeed('A', 1), resolveGroupSeed('A', 2));
            }
        }
    });
}

// --- UI INIT ---

function toggleMobileMenu() {
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    if (!drawer || !backdrop) return;
    const isOpen = drawer.classList.toggle('open');
    backdrop.classList.toggle('open', isOpen);
    const hamburgerBtn = document.getElementById('mobile-menu-btn');
    const bottomMenuBtn = document.querySelector('.mobile-bottom-nav .mbn-item:last-child');
    if (hamburgerBtn) {
        hamburgerBtn.classList.toggle('menu-open', isOpen);
        hamburgerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    if (bottomMenuBtn) bottomMenuBtn.classList.toggle('menu-open', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
    triggerHaptic(10);
}

function closeMobileMenu() {
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    const hamburgerBtn = document.getElementById('mobile-menu-btn');
    const bottomMenuBtn = document.querySelector('.mobile-bottom-nav .mbn-item:last-child');
    if (hamburgerBtn) {
        hamburgerBtn.classList.remove('menu-open');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
    }
    if (bottomMenuBtn) bottomMenuBtn.classList.remove('menu-open');
    document.body.style.overflow = '';
}

function openHeaderStatTarget(target) {
    if (typeof closeMobileMenu === 'function') closeMobileMenu();

    if (target === 'finished' || target === 'live' || target === 'pending') {
        if (typeof activeScheduleCat !== 'undefined') activeScheduleCat = 'ALL';
        if (typeof activeScheduleStatus !== 'undefined') activeScheduleStatus = target;
        if (typeof scheduleOnlyMyTeam !== 'undefined') scheduleOnlyMyTeam = false;
        switchDashboardTab('schedule');
        setTimeout(() => {
            const el = document.getElementById('schedule-tab') || document.getElementById('main-dashboard');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        return;
    }

    if (target === 'online') {
        openOnlineAudienceModal();
    }
}
window.openHeaderStatTarget = openHeaderStatTarget;

function switchDashboardTab(tabName, updateHash = true) {
    if (!tabName) return;
    const validTabs = ['hub', 'standings', 'matches', 'schedule', 'playoffs', 'stats', 'rules'];
    if (!validTabs.includes(tabName)) tabName = 'hub';

    triggerHaptic(8);

    document.querySelectorAll('.nav-btn[data-tab]').forEach(b => {
        const active = b.dataset.tab === tabName;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
        b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    document.querySelectorAll('.mbn-item[data-tab]').forEach(b => {
        const active = b.dataset.tab === tabName;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
        b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    document.querySelectorAll('.drawer-item[data-tab]').forEach(b => {
        const active = b.dataset.tab === tabName;
        b.classList.toggle('active', active);
        b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    document.querySelectorAll('.tab-content').forEach(c => {
        c.style.display = 'none';
        c.classList.remove('active-tab');
    });

    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
        targetTab.style.display = 'block';
        targetTab.classList.add('active-tab');
    }

    if (updateHash && window.history && window.history.replaceState) {
        try {
            const url = new URL(window.location.href);
            url.hash = tabName === 'hub' ? '' : tabName;
            window.history.replaceState(null, '', url.toString());
        } catch (_) {}
    }

    // Ocultar el banner persistente en la pestaña Inicio (ya tiene su propio bloque Hero / Espectador / Pareja)
    const myTeamBanner = document.getElementById('my-team-banner');
    if (myTeamBanner) {
        myTeamBanner.style.display = tabName === 'hub' ? 'none' : 'block';
    }

    try {
        if (tabName === 'hub') renderPlayerHub();
        else if (tabName === 'playoffs') {
            syncTabsToFavoriteTeam(false);
            if (!activePlayoffCat && tournamentData.categories.length > 0) activePlayoffCat = tournamentData.categories[0];
            renderCategoryTabs('playoffs-categories', activePlayoffCat, (cat) => {
                activePlayoffCat = cat;
                renderBrackets();
            });
            renderBrackets();
        } else if (tabName === 'matches') {
            syncTabsToFavoriteTeam(false);
            if (!activeMatchesCat && tournamentData.categories.length > 0) activeMatchesCat = tournamentData.categories[0];
            renderCategoryTabs('matches-categories', activeMatchesCat, (cat) => {
                activeMatchesCat = cat;
                renderMatches();
            });
            renderMatches();
        } else if (tabName === 'schedule') {
            renderSchedule(false);
        } else if (tabName === 'standings') {
            syncTabsToFavoriteTeam(false);
            if (!activeStandingsCat && tournamentData.categories.length > 0) activeStandingsCat = tournamentData.categories[0];
            renderCategoryTabs('standings-categories', activeStandingsCat, (cat) => {
                activeStandingsCat = cat;
                renderStandings();
            });
            renderStandings();
        } else if (tabName === 'stats') {
            syncTabsToFavoriteTeam(false);
            if (typeof initStats === 'function') initStats();
        }
    } catch (tabErr) {
        console.error(`Error rendering tab ${tabName}:`, tabErr);
    }

    if (window.innerWidth <= 768) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function init() {
    // Only run if basic UI elements exist (Dashboard)
    if (document.getElementById('brackets-container')) {
        try {
            updateUI();
        } catch (err) {
            console.error("Error in initial updateUI:", err);
        }

        // Navegación por teclado (Flechas Izquierda/Derecha) en barras de pestañas principales y sub-categorías
        document.addEventListener('keydown', (ev) => {
            if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
            const tabEl = ev.target && ev.target.closest ? ev.target.closest('[role="tab"]') : null;
            if (!tabEl) return;
            const tabList = tabEl.closest('[role="tablist"]');
            if (!tabList) return;
            const tabs = Array.from(tabList.querySelectorAll('[role="tab"]:not([disabled])'));
            if (tabs.length < 2) return;
            const idx = tabs.indexOf(tabEl);
            if (idx === -1) return;
            ev.preventDefault();
            const nextIdx = ev.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
            tabs[nextIdx].focus();
            tabs[nextIdx].click();
        });

        // Search
        const searchInput = document.getElementById('standings-search');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                renderStandings();
            });
        }

        const matchSearchInput = document.getElementById('matches-search');
        if (matchSearchInput) {
            matchSearchInput.addEventListener('input', () => {
                renderMatches();
            });
        }

        initPwaInstallPrompt();
    }
}

function updateUI() {
    if (typeof validateAndRepairData === 'function') validateAndRepairData();
    if (!tournamentData) return;

    autoDetectTeamFromUrl();
    syncTabsToFavoriteTeam(false);

    // Init Defaults if missing (safety)
    if (!activeStandingsCat && tournamentData.categories.length > 0) activeStandingsCat = tournamentData.categories[0];
    if (!activeMatchesCat && tournamentData.categories.length > 0) activeMatchesCat = tournamentData.categories[0];
    if (!activePlayoffCat && tournamentData.categories.length > 0) activePlayoffCat = tournamentData.categories[0];

    renderCategoryTabs('standings-categories', activeStandingsCat, (cat) => {
        activeStandingsCat = cat;
        renderStandings();
    });

    renderCategoryTabs('matches-categories', activeMatchesCat, (cat) => {
        activeMatchesCat = cat;
        renderMatches();
    });

    renderCategoryTabs('playoffs-categories', activePlayoffCat, (cat) => {
        activePlayoffCat = cat;
        renderBrackets();
    });

    renderMyTeamBanner();

    // Lazy-render por pestaña activa: evita re-pintar las 6 pestañas ocultas en cada punto de Firebase
    const activeTabEl = document.querySelector('.tab-content.active-tab');
    const activeTabId = activeTabEl ? activeTabEl.id : 'hub-tab';

    if (activeTabId === 'hub-tab') renderPlayerHub();
    else if (activeTabId === 'standings-tab') renderStandings();
    else if (activeTabId === 'matches-tab') renderMatches();
    else if (activeTabId === 'schedule-tab') renderSchedule();
    else if (activeTabId === 'playoffs-tab') renderBrackets();
    else if (activeTabId === 'stats-tab') {
        try {
            if (typeof renderStatsCharts === 'function') renderStatsCharts();
        } catch (e) { console.error("Error rendering stats:", e); }
    } else {
        renderPlayerHub();
    }

    // Ocultar banner superior en Inicio para no duplicar la tarjeta de Pareja / Modo Espectador
    const hubTab = document.getElementById('hub-tab');
    const myTeamBanner = document.getElementById('my-team-banner');
    if (hubTab && myTeamBanner) {
        const isHubActive = hubTab.classList.contains('active-tab') && hubTab.style.display !== 'none';
        myTeamBanner.style.display = isHubActive ? 'none' : 'block';
    }
    renderTicker(); // Initialize ticker with results
    renderPublicCollaborators(); // Render collaborators showcase
    initCarousel(); // Initialize sponsor carousel
    updateHeaderStats(); // Update header stats
}

function renderCategoryTabs(containerId, activeCat, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.setAttribute('role', 'tablist');
    const favMeta = typeof getFavoriteTeamMeta === 'function' ? getFavoriteTeamMeta() : null;

    container.innerHTML = '';
    tournamentData.categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'tab');
        const isActive = cat === activeCat;
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        const catSlug = typeof getCategoryClass === 'function' ? getCategoryClass(cat) : 'default';
        const isMyCat = favMeta && favMeta.category === cat;
        btn.className = `sub-nav-btn cat-tab-${catSlug} ${isActive ? 'active' : ''} ${isMyCat ? 'is-my-cat-tab' : ''}`;
        btn.innerHTML = isMyCat ? `<i class="fas fa-star" style="color:#eab308; margin-right:4px;"></i>${safeHtml(cat)}` : safeHtml(cat);
        if (isMyCat) btn.title = `Tu categoría (${favMeta.name})`;
        btn.onclick = () => {
            if (btn.classList.contains('active')) return;
            const all = container.querySelectorAll('.sub-nav-btn');
            all.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            onSelect(cat);
        };
        container.appendChild(btn);
    });
}

// --- SCHEDULE HUB GENERATION ---
let activeScheduleCat = 'ALL';
let activeScheduleGroup = 'ALL';
let scheduleSearchTerm = '';
let activeScheduleTime = 'ALL';
let activeScheduleCourt = 'ALL';
let activeScheduleStatus = 'ALL'; // 'ALL' | 'live' | 'pending' | 'finished'
let scheduleOnlyMyTeam = false;
let scheduleViewMode = (typeof window !== 'undefined' && window.innerWidth <= 900) ? 'time' : 'grid'; // 'time' | 'court' | 'grid'
let scheduleGridPage = 0;
let scheduleGridShowAll = false;
let isAdminScheduleMode = false;
let adminViewMode = 'list'; // 'list' | 'courts' | 'standings' | 'schedule' | 'collaborators'

function setAdminViewMode(mode) {
    adminViewMode = mode;
    isAdminScheduleMode = (mode === 'schedule');
    const listView = document.getElementById('admin-matches-grid');
    const courtsView = document.getElementById('admin-courts-view');
    const standingsView = document.getElementById('admin-standings-view');
    const editorView = document.getElementById('admin-schedule-editor');
    const collaboratorsView = document.getElementById('admin-collaborators-view');
    const chronicleView = document.getElementById('admin-chronicle-view');
    const launchKitView = document.getElementById('admin-launchkit-view');
    const americanaView = document.getElementById('admin-americana-view');
    const rescueView = document.getElementById('admin-rescue-view');
    const tvView = document.getElementById('admin-tv-view');
    const catNav = document.getElementById('admin-categories');
    const phaseNav = document.getElementById('admin-phase-nav');
    const subFilters = document.getElementById('admin-subfilters-bar');

    if (listView) listView.style.display = mode === 'list' ? 'grid' : 'none';
    if (courtsView) courtsView.style.display = mode === 'courts' ? 'grid' : 'none';
    if (standingsView) standingsView.style.display = mode === 'standings' ? 'grid' : 'none';
    if (editorView) editorView.style.display = mode === 'schedule' ? 'block' : 'none';
    if (collaboratorsView) collaboratorsView.style.display = mode === 'collaborators' ? 'block' : 'none';
    if (chronicleView) chronicleView.style.display = mode === 'chronicle' ? 'block' : 'none';
    if (launchKitView) launchKitView.style.display = mode === 'launchkit' ? 'block' : 'none';
    if (americanaView) americanaView.style.display = mode === 'americana' ? 'block' : 'none';
    if (rescueView) rescueView.style.display = mode === 'rescue' ? 'block' : 'none';
    if (tvView) tvView.style.display = mode === 'tv' ? 'block' : 'none';
    if (catNav) catNav.style.display = (mode === 'list' || mode === 'standings') ? 'flex' : 'none';
    if (phaseNav) phaseNav.style.display = mode === 'list' ? 'flex' : 'none';
    if (subFilters) subFilters.style.display = mode === 'list' ? 'flex' : 'none';

    document.querySelectorAll('.admin-mode-btn').forEach(b => {
        const isCurrent = b.dataset.mode === mode;
        b.classList.toggle('active-mode', isCurrent);
        b.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });

    if (mode === 'tv' && typeof renderAdminTvControlView === 'function') {
        renderAdminTvControlView();
        return;
    }

    if (mode === 'chronicle' && typeof renderAdminChronicleSection === 'function') {
        renderAdminChronicleSection();
        return;
    }

    if (mode === 'launchkit' && typeof renderAdminLaunchKitSection === 'function') {
        renderAdminLaunchKitSection();
        return;
    }

    if (mode === 'americana' && typeof renderAdminAmericanaSection === 'function') {
        renderAdminAmericanaSection();
        return;
    }

    if (mode === 'rescue' && typeof renderAdminRescueSection === 'function') {
        renderAdminRescueSection();
        return;
    }

    refreshAdminView();
}

function toggleScheduleEditor() {
    setAdminViewMode(adminViewMode === 'schedule' ? 'list' : 'schedule');
}

function renderAdminStandingsView() {
    const container = document.getElementById('admin-standings-view');
    if (!container || !tournamentData) return;

    if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

    if (!activeAdminCat && tournamentData.categories.length > 0) {
        activeAdminCat = tournamentData.categories[0];
    }

    renderCategoryTabs('admin-categories', activeAdminCat, (cat) => {
        activeAdminCat = cat;
        renderAdminStandingsView();
    });

    const cat = activeAdminCat;
    const qualReport = getCategoryQualificationReport(cat);
    const catMatches = (tournamentData.matches || []).filter(m => m.category === cat);
    const groups = qualReport.groups;
    const qualLimit = qualReport.directQualLimit;

    let html = '';
    groups.forEach(grp => {
        const gr = qualReport.groupReports[grp];
        const std = gr ? gr.standings : getStandings(cat, grp);
        const grpBadge = gr && gr.isClosed
            ? `<span style="font-size:0.72rem; background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:999px; font-weight:800;">✔ CERRADO (${gr.finishedMatches}/${gr.totalMatches})</span>`
            : `<span style="font-size:0.72rem; background:#fef3c7; color:#92400e; padding:2px 8px; border-radius:999px; font-weight:800;">⚡ EN CURSO (${gr ? gr.finishedMatches : 0}/${gr ? gr.totalMatches : 0}) · Top ${qualLimit} pasan</span>`;

        const tiesHtml = (gr && gr.ties && gr.ties.length > 0)
            ? `<div style="margin-top:0.65rem; padding:0.55rem 0.7rem; background:#f8fafc; border:1px solid #cbd5e1; border-left:4px solid #0284c7; border-radius:8px; font-size:0.76rem; color:#1e293b;">
                <div style="font-weight:900; color:#0369a1; margin-bottom:0.25rem;"><i class="fas fa-balance-scale"></i> Auditoría automática de desempate:</div>
                ${gr.ties.map(tr => tr.explanations.map(ex => `<div style="margin-top:0.2rem;">• <strong>${safeHtml(ex.stepTitle)}:</strong> ${safeHtml(ex.detail)}</div>`).join('')).join('')}
               </div>`
            : '';

        html += `
            <div class="als-card">
                <h3 class="als-title">
                    <span>${safeHtml(cat)} · GRUPO ${safeHtml(grp)}</span>
                    ${grpBadge}
                </h3>
                <table class="als-table">
                    <thead>
                        <tr><th>Pos / Pareja</th><th>PTS</th><th>PJ</th><th>DIF</th><th>GF:GC</th><th>Estado</th></tr>
                    </thead>
                    <tbody>
                        ${std.map((t, i) => {
                            const stIcon = t.qualStatus === 'locked'
                                ? '<span style="color:#15803d; font-weight:900;">🔒 Clasif.</span>'
                                : (t.qualStatus === 'provisional'
                                    ? '<span style="color:#0284c7; font-weight:800;">⚡ Prov.</span>'
                                    : (t.qualStatus === 'eliminated'
                                        ? '<span style="color:#94a3b8;">Elim.</span>'
                                        : '<span style="color:#d97706;">En lucha</span>'));
                            return `
                            <tr class="${i < qualLimit ? 'als-qual' : 'als-non-qual'}">
                                <td>${i + 1}º. ${safeHtml(t.name)}${t.liveMatch ? ` <span style="color:#dc2626; font-size:0.7rem; font-weight:900;">(LIVE ${t.liveMatch.myScore}-${t.liveMatch.rivalScore})</span>` : ''}</td>
                                <td style="font-weight:900; color:#15803d;">${t.points}</td>
                                <td>${t.played}</td>
                                <td style="font-weight:800; color:${t.diff >= 0 ? '#16a34a' : '#dc2626'};">${t.diff > 0 ? '+' + t.diff : t.diff}</td>
                                <td style="font-size:0.78rem; color:#475569;">${t.gf}:${t.ga}</td>
                                <td style="font-size:0.75rem;">${stIcon}</td>
                            </tr>
                        `;
                        }).join('')}
                    </tbody>
                </table>
                <div style="display:flex; gap:1rem; flex-wrap:wrap; margin-top:0.5rem; font-size:0.74rem; font-weight:700; color:#334155;">
                    <span><i class="fas fa-square" style="color:#16a34a;"></i> Clasificados (Top ${qualLimit})</span>
                    <span><i class="fas fa-square" style="color:#ef4444;"></i> No clasificados</span>
                </div>
                ${tiesHtml}
            </div>
        `;
    });

    const playoffs = catMatches.filter(m => m.stage && m.stage !== 'group');
    if (playoffs.length > 0) {
        html += `
            <div class="als-card">
                <h3 class="als-title">
                    <span><i class="fas fa-trophy" style="color:#eab308;"></i> ELIMINATORIAS EN VIVO · ${safeHtml(cat)}</span>
                    <span style="font-size:0.75rem; color:#6b7280;">Apunta aquí también</span>
                </h3>
                <div style="display:flex; flex-direction:column; gap:0.65rem;">
                    ${playoffs.map(pm => {
                        const isFin = pm.status === 'finished';
                        const isLive = pm.status === 'live';
                        const dis = isFin ? 'disabled' : '';
                        return `
                            <div style="border:1px solid ${isLive ? '#ef4444' : '#e5e7eb'}; border-radius:10px; padding:0.65rem 0.75rem; background:${isFin ? '#fafafa' : '#ffffff'};">
                                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem; font-weight:800; color:#4b5563; margin-bottom:0.45rem;">
                                    <span>${safeHtml(pm.matchName || pm.stage.toUpperCase())} · ${safeHtml(pm.time)} · ${safeHtml(pm.court)}</span>
                                    <div style="display:flex; gap:0.35rem;">
                                        <button type="button" class="btn-reopen btn-icon-edit" style="padding:0.22rem 0.45rem; font-size:0.72rem;" onclick="adminEditMatch(${pm.id})" title="Editar"><i class="fas fa-pen"></i></button>
                                        <button type="button" class="btn-reopen ${pm.status === 'pending' ? 'btn-action-start' : (isLive ? 'btn-action-finish' : 'btn-action-reopen')}" style="padding:0.22rem 0.55rem; font-size:0.72rem;" onclick="toggleMatchStatus(${pm.id})">
                                            ${pm.status === 'pending' ? 'INICIAR' : (isLive ? 'FINALIZAR' : 'REABRIR')}
                                        </button>
                                    </div>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.3rem;">
                                    <span style="font-weight:700; font-size:0.88rem;">${safeHtml(pm.teamA)}</span>
                                    <div class="amc-score-control">
                                        <button type="button" class="ctrl-btn btn-minus" style="width:28px; height:28px; font-size:0.95rem;" ${dis} onclick="updateScore(${pm.id}, 'teamA', -1)">−</button>
                                        <span class="score-val" data-score-a="${pm.id}" style="font-size:1.15rem; min-width:24px;">${pm.scoreA ?? 0}</span>
                                        <button type="button" class="ctrl-btn btn-plus" style="width:28px; height:28px; font-size:0.95rem;" ${dis} onclick="updateScore(${pm.id}, 'teamA', 1)">+</button>
                                    </div>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <span style="font-weight:700; font-size:0.88rem;">${safeHtml(pm.teamB)}</span>
                                    <div class="amc-score-control">
                                        <button type="button" class="ctrl-btn btn-minus" style="width:28px; height:28px; font-size:0.95rem;" ${dis} onclick="updateScore(${pm.id}, 'teamB', -1)">−</button>
                                        <span class="score-val" data-score-b="${pm.id}" style="font-size:1.15rem; min-width:24px;">${pm.scoreB ?? 0}</span>
                                        <button type="button" class="ctrl-btn btn-plus" style="width:28px; height:28px; font-size:0.95rem;" ${dis} onclick="updateScore(${pm.id}, 'teamB', 1)">+</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    container.innerHTML = html || '<div class="admin-empty-state"><p>Sin datos para esta categoría.</p></div>';
}
window.renderAdminStandingsView = renderAdminStandingsView;

function refreshAdminView() {
    if (adminViewMode === 'schedule') {
        renderSchedule(true);
    } else if (adminViewMode === 'courts') {
        renderAdminCourtsView();
    } else if (adminViewMode === 'standings') {
        renderAdminStandingsView();
    } else if (adminViewMode === 'collaborators') {
        renderAdminCollaboratorsView();
    } else {
        initAdmin();
    }
    updateUndoButtonUI();
}

// =========================================================
// GESTIÓN DE COLABORADORES Y LOGOS (ADMIN + WEB + TV)
// =========================================================
const DEFAULT_COLLABORATORS = [
    {
        id: 'fixed_somos_padel',
        name: 'Somos Pádel Barcelona',
        logo: 'logos-colaboradores/somos-padel-barcelona.jpg',
        url: '',
        tier: 'oro',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_padel_prat',
        name: 'Padel Barcelona - el Prat',
        logo: 'logos-colaboradores/padel-barcelona-el-prat.png',
        url: '',
        tier: 'oro',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_electrolit',
        name: 'Electrolit',
        logo: 'logos-colaboradores/electrolit.webp',
        url: '',
        tier: 'plata',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_sevenkarbon',
        name: 'SevenKarbon Pádel',
        logo: 'logos-colaboradores/sevenkarbon-padel.webp',
        url: '',
        tier: 'plata',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_sanytol',
        name: 'Sanytol',
        logo: 'logos-colaboradores/sanytol.png',
        url: '',
        tier: 'plata',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_lit',
        name: 'LIT',
        logo: 'logos-colaboradores/lit.avif',
        url: 'https://www.litsalt.com',
        tier: 'plata',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_impro_show',
        name: 'Impro Show!',
        logo: 'logos-colaboradores/impro-show.jpg',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_dori_dori',
        name: "Dori Dori l'Obrador",
        logo: 'logos-colaboradores/dori-dori-lobrador.png',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_kiromasalva',
        name: 'Kiromasalva',
        logo: 'logos-colaboradores/kiromasalva.webp',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_delta_restaurant',
        name: 'Delta Restaurant',
        logo: 'logos-colaboradores/delta-restaurant.webp',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_babolat',
        name: 'Babolat',
        logo: 'logos-colaboradores/babolat.webp',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_la_dormilona',
        name: 'La Dormilona Brand',
        logo: 'logos-colaboradores/la-dormilona-brand.webp',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    },
    {
        id: 'fixed_lensa',
        name: 'Lensa',
        logo: 'logos-colaboradores/lensa.jpg',
        url: '',
        tier: 'colaborador',
        active: true,
        fixed: true
    }
];

const LEGACY_SPONSOR_REGEX = /(?:^|\/)sponsor_(?:[0-6]|dormilona)\.png(?:$|\?)/i;
const LEGACY_SPONSOR_NAME_REGEX = /^(?:colaborador\s*[1-7]|dormilona)$/i;

function isLegacyCollaborator(c) {
    if (!c || typeof c !== 'object') return true;
    const id = String(c.id || '').trim().toLowerCase();
    const logo = String(c.logo || '').trim();
    const name = String(c.name || '').trim();
    if (id.startsWith('def_')) return true;
    if (LEGACY_SPONSOR_REGEX.test(logo)) return true;
    if (LEGACY_SPONSOR_NAME_REGEX.test(name)) return true;
    return false;
}

let colabPreviewDarkBg = false;

function getCollaboratorsList(onlyActive = false) {
    const saved = (tournamentData && Array.isArray(tournamentData.collaborators))
        ? tournamentData.collaborators.filter(c => c && typeof c === 'object' && c.logo && !isLegacyCollaborator(c))
        : [];

    const deletedIds = new Set(
        (tournamentData && Array.isArray(tournamentData.deletedCollaboratorIds))
            ? tournamentData.deletedCollaboratorIds
            : []
    );

    const normName = (v) => String(v || '').trim().toLowerCase();
    const fixedIds = new Set(DEFAULT_COLLABORATORS.map(c => c.id));
    const fixedLogos = new Set(DEFAULT_COLLABORATORS.map(c => c.logo));
    const fixedNames = new Set(DEFAULT_COLLABORATORS.map(c => normName(c.name)));

    // Mantener los colaboradores oficiales no eliminados (permitiendo editar URL/nombre/tier y eliminar desde Admin)
    const fixedMerged = DEFAULT_COLLABORATORS
        .filter(def => !deletedIds.has(def.id))
        .map(def => {
            const override = saved.find(s => s.id === def.id || s.logo === def.logo || normName(s.name) === normName(def.name));
            return {
                id: def.id,
                name: (override && override.name) ? override.name : def.name,
                logo: def.logo,
                url: (override && typeof override.url === 'string') ? override.url : def.url,
                tier: (override && override.tier) ? override.tier : (def.tier || 'colaborador'),
                active: override ? override.active !== false : true,
                fixed: true
            };
        });

    // Añadir cualquier colaborador extra guardado en Admin que no duplique a los fijos ni haya sido eliminado
    const extras = saved
        .filter(s => !fixedIds.has(s.id) && !fixedLogos.has(s.logo) && !fixedNames.has(normName(s.name)) && !deletedIds.has(s.id))
        .map((c, idx) => ({
            id: c.id || `colab_${idx}`,
            name: c.name || `Colaborador ${idx + 1}`,
            logo: c.logo,
            url: c.url || '',
            tier: c.tier || 'colaborador',
            active: c.active !== false
        }));

    // Respetar el orden guardado si existe, añadiendo al final los nuevos que aún no estén en saved
    const mergedById = new Map([...fixedMerged, ...extras].map(c => [c.id, c]));
    const normalized = [];
    const seen = new Set();
    for (const s of saved) {
        const match = mergedById.get(s.id)
            || [...mergedById.values()].find(m => m.logo === s.logo || normName(m.name) === normName(s.name));
        if (match && !seen.has(match.id)) {
            normalized.push(match);
            seen.add(match.id);
        }
    }
    for (const item of mergedById.values()) {
        if (!seen.has(item.id)) {
            normalized.push(item);
            seen.add(item.id);
        }
    }

    return onlyActive ? normalized.filter(c => c.active) : normalized;
}
window.getCollaboratorsList = getCollaboratorsList;

function formatCollaboratorLink(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return null;
    if (clean.startsWith('@')) {
        const handle = clean.replace(/^@+/, '').replace(/\/+$/, '');
        if (!handle) return null;
        return {
            href: `https://instagram.com/${encodeURIComponent(handle)}`,
            label: `@${handle}`,
            icon: 'fab fa-instagram',
            isInstagram: true
        };
    }
    const lower = clean.toLowerCase();
    const href = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    if (lower.includes('instagram.com/')) {
        const match = clean.match(/instagram\.com\/([^/?#]+)/i);
        const label = match && match[1] ? `@${match[1]}` : clean.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
        return {
            href,
            label,
            icon: 'fab fa-instagram',
            isInstagram: true
        };
    }
    const label = clean.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    return {
        href,
        label,
        icon: 'fas fa-globe',
        isInstagram: false
    };
}
window.formatCollaboratorLink = formatCollaboratorLink;

function renderPublicCollaborators() {
    const grid = document.getElementById('app-collaborators-grid');
    if (!grid) return;
    const list = getCollaboratorsList(true);
    const section = document.getElementById('app-collaborators-section');
    if (list.length === 0) {
        if (section) section.style.display = 'none';
        return;
    }
    if (section) section.style.display = '';
    grid.innerHTML = list.map(c => {
        const name = safeHtml(c.name || 'Colaborador Oficial');
        const link = formatCollaboratorLink(c.url);
        const inner = `
            <div class="app-colab-logo">
                <img src="${c.logo}" alt="${name}" loading="lazy">
            </div>
            <div class="app-colab-body">
                <div class="app-colab-name">${name}</div>
                ${link ? `<div class="app-colab-link ${link.isInstagram ? 'is-ig' : ''}"><i class="${link.icon}"></i> <span>${safeHtml(link.label)}</span></div>` : ''}
            </div>
        `;
        if (link) {
            return `<a class="app-colab-card is-clickable" href="${safeHtml(link.href)}" target="_blank" rel="noopener noreferrer" title="Visitar ${name}">${inner}</a>`;
        }
        return `<div class="app-colab-card">${inner}</div>`;
    }).join('');
}
window.renderPublicCollaborators = renderPublicCollaborators;

function ensureCollaboratorsArray() {
    if (!tournamentData) return [];
    tournamentData.collaborators = getCollaboratorsList(false);
    return tournamentData.collaborators;
}

function optimizeLogoImageFile(file, maxDim = 480) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Formato de imagen no válido'));
            img.onload = () => {
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;
                if (w > maxDim || h > maxDim) {
                    const ratio = Math.min(maxDim / w, maxDim / h);
                    w = Math.max(1, Math.round(w * ratio));
                    h = Math.max(1, Math.round(h * ratio));
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                // Usar WebP si está soportado (mantiene transparencia y pesa mucho menos), con fallback a PNG
                let dataUrl = canvas.toDataURL('image/webp', 0.88);
                if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
                    dataUrl = canvas.toDataURL('image/png');
                }
                resolve(dataUrl);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleCollaboratorFilesUpload(fileList) {
    const files = Array.from(fileList || []).filter(f => f && f.type && f.type.startsWith('image/'));
    if (!files.length) {
        showToast('Selecciona uno o varios archivos de imagen (PNG, JPG, WebP, SVG).', 'warning');
        return;
    }

    const list = ensureCollaboratorsArray();
    let addedCount = 0;

    for (const file of files) {
        try {
            const dataUrl = await optimizeLogoImageFile(file, 480);
            const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || `Colaborador ${list.length + 1}`;
            list.push({
                id: 'colab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                name: cleanName,
                logo: dataUrl,
                url: '',
                active: true
            });
            addedCount++;
        } catch (err) {
            console.error('Error procesando logo:', file.name, err);
            showToast(`No se pudo cargar "${file.name}".`, 'error');
        }
    }

    if (addedCount > 0) {
        try {
            await saveState();
        } catch (err) {
            console.warn('Colaborador guardado en local (Firebase pendiente):', err);
        }
        renderAdminCollaboratorsView();
        if (typeof renderPublicCollaborators === 'function') renderPublicCollaborators();
        showToast(addedCount === 1 ? 'Logo de colaborador añadido y guardado.' : `${addedCount} logos añadidos y guardados.`, 'success');
    }
}
window.handleCollaboratorFilesUpload = handleCollaboratorFilesUpload;

async function addCollaboratorByUrl() {
    const nameInput = document.getElementById('colab-new-name');
    const logoInput = document.getElementById('colab-new-logo-url');
    const urlInput = document.getElementById('colab-new-web-url');
    const logo = (logoInput?.value || '').trim();
    if (!logo) {
        showToast('Introduce la URL o ruta del logo.', 'warning');
        return;
    }
    const list = ensureCollaboratorsArray();
    const name = (nameInput?.value || '').trim() || `Colaborador ${list.length + 1}`;
    const url = (urlInput?.value || '').trim();

    list.push({
        id: 'colab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name,
        logo,
        url,
        active: true
    });

    try {
        await saveState();
    } catch (err) {
        console.warn('Colaborador guardado en local (Firebase pendiente):', err);
    }
    if (nameInput) nameInput.value = '';
    if (logoInput) logoInput.value = '';
    if (urlInput) urlInput.value = '';
    renderAdminCollaboratorsView();
    if (typeof renderPublicCollaborators === 'function') renderPublicCollaborators();
    showToast(`Colaborador "${name}" añadido y guardado.`, 'success');
}
window.addCollaboratorByUrl = addCollaboratorByUrl;

async function updateCollaboratorField(id, field, value) {
    const list = ensureCollaboratorsArray();
    const item = list.find(c => c.id === id);
    if (!item) return;
    item[field] = String(value || '').trim();
    await saveState();
    showToast('Colaborador actualizado.', 'success', 1800);
}
window.updateCollaboratorField = updateCollaboratorField;

async function toggleCollaboratorActive(id) {
    const list = ensureCollaboratorsArray();
    const item = list.find(c => c.id === id);
    if (!item) return;
    item.active = item.active === false ? true : false;
    await saveState();
    renderAdminCollaboratorsView();
    showToast(item.active ? `"${item.name}" visible.` : `"${item.name}" oculto.`, 'info', 2000);
}
window.toggleCollaboratorActive = toggleCollaboratorActive;

async function moveCollaborator(id, direction) {
    const list = ensureCollaboratorsArray();
    const idx = list.findIndex(c => c.id === id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    await saveState();
    renderAdminCollaboratorsView();
}
window.moveCollaborator = moveCollaborator;

async function deleteCollaborator(id) {
    const list = ensureCollaboratorsArray();
    const item = list.find(c => c.id === id);
    if (!item) return;
    if (!confirm(`¿Eliminar el colaborador "${item.name}"?`)) return;
    if (!Array.isArray(tournamentData.deletedCollaboratorIds)) {
        tournamentData.deletedCollaboratorIds = [];
    }
    if (!tournamentData.deletedCollaboratorIds.includes(id)) {
        tournamentData.deletedCollaboratorIds.push(id);
    }
    tournamentData.collaborators = list.filter(c => c.id !== id);
    await saveState();
    renderAdminCollaboratorsView();
    showToast(`Colaborador "${item.name}" eliminado.`, 'info');
}
window.deleteCollaborator = deleteCollaborator;

async function resetDefaultCollaborators() {
    if (!confirm('¿Restaurar los colaboradores oficiales fijos?')) return;
    tournamentData.deletedCollaboratorIds = [];
    tournamentData.collaborators = DEFAULT_COLLABORATORS.map(c => ({ ...c }));
    await saveState();
    renderAdminCollaboratorsView();
    showToast('Colaboradores oficiales restaurados.', 'success');
}
window.resetDefaultCollaborators = resetDefaultCollaborators;

function toggleCollaboratorPreviewBg() {
    colabPreviewDarkBg = !colabPreviewDarkBg;
    renderAdminCollaboratorsView();
}
window.toggleCollaboratorPreviewBg = toggleCollaboratorPreviewBg;

function copySponsorsReportWhatsApp() {
    const list = getCollaboratorsList(true);
    if (!list.length) {
        if (typeof showToast === 'function') showToast('No hay patrocinadores visibles para compartir', 'warning');
        return;
    }
    const tierLabel = { oro: '🥇 PATROCINADOR OFICIAL', plata: '🥈 PARTNER', colaborador: '🤝 COLABORADOR' };
    const lines = [
        `🤝✨ *GRACIAS A NUESTROS PATROCINADORES · 5º OPEN SOMOSPÁDEL BCN* 🎾🏆`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `Este torneo es posible gracias al apoyo de nuestras marcas colaboradoras:`,
        ``
    ];
    list.forEach(c => {
        const t = tierLabel[c.tier || 'colaborador'] || '🤝 COLABORADOR';
        lines.push(`• *${c.name}* (${t})${c.url ? ` — ${c.url}` : ''}`);
    });
    lines.push(``, `📲 ¡Descubre sus ventajas y síguelos en redes! #SomosPadelBCN`);
    const text = lines.join('\n');
    navigator.clipboard?.writeText(text).then(() => {
        if (typeof showToast === 'function') showToast('Informe de patrocinadores copiado para WhatsApp', 'success');
    }).catch(() => {});
}
window.copySponsorsReportWhatsApp = copySponsorsReportWhatsApp;

async function downloadSponsorsPhotocallImage() {
    const list = getCollaboratorsList(true);
    if (!list.length) {
        if (typeof showToast === 'function') showToast('Activa al menos un patrocinador para generar el muro', 'warning');
        return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#070c16');
    bg.addColorStop(0.55, '#0b111d');
    bg.addColorStop(1, '#121d33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = 'rgba(204, 255, 0, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1008, 1278);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ccff00';
    ctx.font = '900 40px Outfit, sans-serif';
    ctx.fillText('5º OPEN SOMOSPÁDEL BCN', 540, 118);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Outfit, sans-serif';
    ctx.fillText('GRACIAS A NUESTROS PATROCINADORES Y COLABORADORES', 540, 166);

    const isFileProtocol = window.location.protocol === 'file:';
    const loadImg = (src) => new Promise(resolve => {
        if (!src) { resolve(null); return; }
        const tryLoad = (useCors) => {
            const img = new Image();
            if (useCors) img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => {
                if (useCors) tryLoad(false);
                else resolve(null);
            };
            img.src = src;
        };
        tryLoad(!isFileProtocol);
    });

    const loaded = await Promise.all(list.slice(0, 12).map(async c => ({ ...c, img: await loadImg(c.logo) })));
    const cols = loaded.length <= 4 ? 2 : 3;
    const rows = Math.ceil(loaded.length / cols);
    const padX = 76;
    const gap = 28;
    const cardW = (1080 - padX * 2 - gap * (cols - 1)) / cols;
    const cardH = Math.min(230, (960 - gap * (rows - 1)) / Math.max(rows, 1));
    const startY = 225;

    loaded.forEach((item, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = padX + col * (cardW + gap);
        const y = startY + row * (cardH + gap);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, cardW, cardH);
        if (item.tier === 'oro') {
            ctx.strokeStyle = '#ccff00';
            ctx.lineWidth = 4;
            ctx.strokeRect(x, y, cardW, cardH);
        }

        if (item.img) {
            const maxW = cardW - 36;
            const maxH = cardH - 58;
            const ratio = Math.min(maxW / item.img.width, maxH / item.img.height, 1);
            const dw = item.img.width * ratio;
            const dh = item.img.height * ratio;
            ctx.drawImage(item.img, x + (cardW - dw) / 2, y + 14 + (maxH - dh) / 2, dw, dh);
        }

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 18px Outfit, sans-serif';
        ctx.fillText((item.name || '').slice(0, 24), x + cardW / 2, y + cardH - 16);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px Outfit, sans-serif';
    ctx.fillText('#SomosPadelBCN · Patrocinio Oficial del Torneo', 540, 1280);

    try {
        const a = document.createElement('a');
        a.download = 'SomosPadelBCN_Muro_Patrocinadores.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        if (typeof showToast === 'function') showToast('Muro de Patrocinadores (PNG) descargado', 'success');
    } catch (e) {
        const baseHref = window.location.href.replace(/[^/]*$/, '');
        const cardsHtml = list.slice(0, 12).map(c => `
            <div style="background:#fff;border-radius:10px;padding:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:130px;${c.tier === 'oro' ? 'border:3px solid #ccff00;' : ''}">
                <img src="${c.logo}" alt="${c.name || ''}" style="max-width:100%;max-height:90px;object-fit:contain;">
                <div style="color:#0f172a;font-weight:800;font-size:13px;text-align:center;">${(c.name || '').slice(0, 24)}</div>
            </div>
        `).join('');
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><base href="${baseHref}"><title>Muro Patrocinadores - 5º Open SomosPádel BCN</title>
            <style>*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}body{background:#0b111d;font-family:Outfit,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;padding:24px;}
            .poster{width:760px;background:linear-gradient(180deg,#070c16 0%,#0b111d 55%,#121d33 100%);border:4px solid rgba(204,255,0,.4);padding:40px 36px;text-align:center;color:#fff;}
            .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin:28px 0;}
            .btn{margin-bottom:16px;padding:10px 22px;background:#ccff00;color:#0b111d;border:none;border-radius:8px;font-weight:800;cursor:pointer;font-size:15px;}
            @media print{.btn{display:none;}body{padding:0;background:#070c16;}}</style></head>
            <body><button class="btn" onclick="window.print()">Imprimir / Guardar PDF</button>
            <div class="poster"><h1 style="color:#ccff00;font-size:32px;font-weight:900;">5º OPEN SOMOSPÁDEL BCN</h1>
            <p style="font-size:18px;font-weight:800;margin-top:8px;">GRACIAS A NUESTROS PATROCINADORES Y COLABORADORES</p>
            <div class="grid">${cardsHtml}</div>
            <p style="color:#94a3b8;font-weight:700;font-size:15px;">#SomosPadelBCN · Patrocinio Oficial del Torneo</p></div></body></html>`);
            win.document.close();
        }
        if (typeof showToast === 'function') showToast('Abierto en vista imprimible (modo archivo local)', 'info');
    }
}
window.downloadSponsorsPhotocallImage = downloadSponsorsPhotocallImage;

async function downloadQrPosterImage() {
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1240, 1754);
    bg.addColorStop(0, '#070c16');
    bg.addColorStop(0.55, '#0b111d');
    bg.addColorStop(1, '#121d33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1240, 1754);

    ctx.strokeStyle = 'rgba(204, 255, 0, 0.4)';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 1156, 1670);

    const isFileProtocol = window.location.protocol === 'file:';
    const loadImg = (src) => new Promise(resolve => {
        if (!src) { resolve(null); return; }
        const tryLoad = (useCors) => {
            const img = new Image();
            if (useCors) img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => {
                if (useCors) tryLoad(false);
                else resolve(null);
            };
            img.src = src;
        };
        tryLoad(!isFileProtocol);
    });

    const [logoImg, qrImg] = await Promise.all([
        loadImg('logo-somospadel-bcn.png'),
        loadImg('qr-app-oficial.svg')
    ]);

    if (logoImg) {
        ctx.drawImage(logoImg, 540, 95, 160, 160);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ccff00';
    ctx.font = '900 54px Outfit, sans-serif';
    ctx.fillText('5º OPEN SOMOSPÁDEL BCN', 620, 325);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Outfit, sans-serif';
    ctx.fillText('ESCANEA Y SIGUE EL TORNEO EN DIRECTO', 620, 385);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 26px Outfit, sans-serif';
    ctx.fillText('Tu próxima pista · Cuenta atrás · Clasificación · Cuadros', 620, 432);

    // Caja blanca QR
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(320, 490, 600, 600);
    ctx.strokeStyle = '#ccff00';
    ctx.lineWidth = 8;
    ctx.strokeRect(320, 490, 600, 600);

    if (qrImg) {
        ctx.drawImage(qrImg, 360, 530, 520, 520);
    } else {
        ctx.fillStyle = '#0b111d';
        ctx.font = '900 34px Outfit, sans-serif';
        ctx.fillText('QR APP OFICIAL', 620, 800);
    }

    ctx.fillStyle = '#ccff00';
    ctx.font = '900 30px Outfit, sans-serif';
    ctx.fillText('APUNTA CON LA CÁMARA DE TU MÓVIL', 620, 1165);

    // Patrocinadores al pie (todos los activos)
    const sponsors = getCollaboratorsList(true);
    const sponsorCols = sponsors.length > 6 ? 4 : Math.min(Math.max(sponsors.length, 1), 3);
    if (sponsors.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '800 22px Outfit, sans-serif';
        ctx.fillText('CON EL APOYO DE NUESTROS PATROCINADORES', 620, 1265);

        const loadedSponsors = await Promise.all(sponsors.map(async s => ({ ...s, img: await loadImg(s.logo) })));
        const cols = sponsorCols;
        const rows = Math.ceil(loadedSponsors.length / cols);
        const gap = cols >= 4 ? 20 : 26;
        const maxAreaW = 1040;
        const cardW = Math.min(310, Math.floor((maxAreaW - (cols - 1) * gap) / cols));
        const maxAreaH = 310;
        const cardH = Math.min(125, Math.floor((maxAreaH - (rows - 1) * 18) / rows));
        const totalW = cols * cardW + (cols - 1) * gap;
        const startX = (1240 - totalW) / 2;

        loadedSponsors.forEach((s, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (cardW + gap);
            const y = 1300 + row * (cardH + 18);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, y, cardW, cardH);
            if (s.img) {
                const ratio = Math.min((cardW - 24) / s.img.width, (cardH - 20) / s.img.height, 1);
                const dw = s.img.width * ratio;
                const dh = s.img.height * ratio;
                ctx.drawImage(s.img, x + (cardW - dw) / 2, y + (cardH - dh) / 2, dw, dh);
            }
        });
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 24px Outfit, sans-serif';
    ctx.fillText('#SomosPadelBCN · App Oficial del Torneo', 620, 1675);

    try {
        const a = document.createElement('a');
        a.download = 'SomosPadelBCN_Cartel_QR_Pistas.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        if (typeof showToast === 'function') showToast('Cartel QR A4 listo para imprimir descargado', 'success');
    } catch (e) {
        const baseHref = window.location.href.replace(/[^/]*$/, '');
        const sponsorsHtml = sponsors.map(s => `
            <div style="background:#fff;border-radius:8px;padding:10px;display:flex;align-items:center;justify-content:center;height:88px;">
                <img src="${s.logo}" alt="${s.name || ''}" style="max-width:100%;max-height:70px;object-fit:contain;">
            </div>
        `).join('');
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><base href="${baseHref}"><title>Cartel QR A4 - 5º Open SomosPádel BCN</title>
            <style>*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
            @page{size:A4 portrait;margin:0;}
            body{background:#0b111d;font-family:Outfit,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;padding:20px;}
            .poster{width:210mm;min-height:297mm;background:linear-gradient(180deg,#070c16 0%,#0b111d 55%,#121d33 100%);padding:14mm;display:flex;flex-direction:column;}
            .frame{flex:1;border:3px solid rgba(204,255,0,.45);padding:12mm 10mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;}
            .qr-box{background:#fff;border:5px solid #ccff00;padding:14px;width:98mm;height:98mm;display:flex;align-items:center;justify-content:center;margin:10px 0;}
            .sponsors{display:grid;grid-template-columns:repeat(${sponsorCols},1fr);gap:10px;width:100%;margin-top:10px;}
            .btn{margin-bottom:14px;padding:10px 22px;background:#ccff00;color:#0b111d;border:none;border-radius:8px;font-weight:800;cursor:pointer;font-size:15px;}
            @media print{.btn{display:none;}body{padding:0;background:#070c16;}}</style></head>
            <body><button class="btn" onclick="window.print()">Imprimir / Guardar PDF (A4)</button>
            <div class="poster"><div class="frame">
                <div>
                    <img src="logo-somospadel-bcn.png" alt="SomosPádel BCN" style="width:92px;height:92px;object-fit:contain;margin-bottom:10px;">
                    <h1 style="color:#ccff00;font-size:32px;font-weight:900;">5º OPEN SOMOSPÁDEL BCN</h1>
                    <p style="color:#fff;font-size:19px;font-weight:800;margin-top:6px;">ESCANEA Y SIGUE EL TORNEO EN DIRECTO</p>
                    <p style="color:#94a3b8;font-size:14px;font-weight:600;margin-top:6px;">Tu próxima pista · Cuenta atrás · Clasificación · Cuadros</p>
                </div>
                <div class="qr-box"><img src="qr-app-oficial.svg" alt="QR App Oficial" style="width:100%;height:100%;object-fit:contain;"></div>
                <p style="color:#ccff00;font-size:18px;font-weight:900;">APUNTA CON LA CÁMARA DE TU MÓVIL</p>
                ${sponsors.length ? `<div style="width:100%;"><p style="color:#94a3b8;font-size:13px;font-weight:800;letter-spacing:0.5px;">CON EL APOYO DE NUESTROS PATROCINADORES</p><div class="sponsors">${sponsorsHtml}</div></div>` : ''}
                <p style="color:#cbd5e1;font-size:14px;font-weight:700;">#SomosPadelBCN · App Oficial del Torneo</p>
            </div></div></body></html>`);
            win.document.close();
        }
        if (typeof showToast === 'function') showToast('Cartel QR abierto en vista imprimible A4 (modo archivo local)', 'info');
    }
}
window.downloadQrPosterImage = downloadQrPosterImage;

function getCheckinMap() {
    try {
        const stored = localStorage.getItem('somospadel_checkin_players');
        if (stored) return JSON.parse(stored) || {};
        // Migración automática desde el antiguo check-in de parejas si existía
        const legacy = JSON.parse(localStorage.getItem('somospadel_checkin_teams') || '{}');
        const migrated = {};
        Object.entries(legacy).forEach(([teamName, isPresent]) => {
            if (!isPresent) return;
            String(teamName).split('/').forEach(p => {
                const key = typeof normalizeRafflePlayerKey === 'function'
                    ? normalizeRafflePlayerKey(p)
                    : String(p || '').trim().toLowerCase();
                if (key) migrated[key] = true;
            });
        });
        if (Object.keys(migrated).length) {
            localStorage.setItem('somospadel_checkin_players', JSON.stringify(migrated));
        }
        return migrated;
    } catch (_) { return {}; }
}

function toggleTeamCheckin(playerName) {
    const map = getCheckinMap();
    const key = typeof normalizeRafflePlayerKey === 'function'
        ? normalizeRafflePlayerKey(playerName)
        : String(playerName || '').trim().toLowerCase();
    if (!key) return;
    map[key] = !map[key];
    localStorage.setItem('somospadel_checkin_players', JSON.stringify(map));
    renderAdminCheckinList();
}
window.toggleTeamCheckin = toggleTeamCheckin;

function renderAdminCheckinList() {
    const body = document.getElementById('admin-checkin-list');
    const counter = document.getElementById('admin-checkin-counter');
    if (!body) return;

    const rawQ = (document.getElementById('admin-checkin-search')?.value || '').trim();
    const normKey = (s) => typeof normalizeRafflePlayerKey === 'function'
        ? normalizeRafflePlayerKey(s)
        : String(s || '').trim().toLowerCase();
    const q = normKey(rawQ);
    const onlyMissing = !!document.getElementById('admin-checkin-missing')?.checked;

    const allPlayers = typeof getAllTournamentPlayersForRaffle === 'function'
        ? getAllTournamentPlayersForRaffle()
        : [];
    const map = getCheckinMap();
    const presentCount = allPlayers.filter(p => map[normKey(p)]).length;

    if (counter) counter.textContent = `${presentCount} / ${allPlayers.length} presentes`;

    const filtered = allPlayers.filter(p => {
        const key = normKey(p);
        if (q && !key.includes(q)) return false;
        if (onlyMissing && map[key]) return false;
        return true;
    });

    body.innerHTML = filtered.length ? filtered.map(p => {
        const checked = !!map[normKey(p)];
        const safeName = safeHtml(p).replace(/'/g, "\\'");
        const waMsg = encodeURIComponent(`🎾 ¡Hola ${p}! Te esperamos en pista en el 5º Open SomosPádel BCN. Confirma llegada en mesa de control.`);
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;padding:0.6rem 0.75rem;border:1px solid ${checked ? '#bbf7d0' : '#e2e8f0'};background:${checked ? '#f0fdf4' : '#ffffff'};border-radius:10px;">
                <button type="button" onclick="toggleTeamCheckin('${safeName}')" style="display:flex;align-items:center;gap:0.6rem;background:none;border:none;cursor:pointer;text-align:left;flex:1;font-family:inherit;">
                    <span style="width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:${checked ? '#16a34a' : '#f1f5f9'};color:${checked ? '#fff' : '#94a3b8'};font-size:0.8rem;">
                        <i class="fas fa-check"></i>
                    </span>
                    <strong style="font-size:0.88rem;color:#0f172a;">${safeHtml(p)}</strong>
                </button>
                ${!checked ? `<a href="https://wa.me/?text=${waMsg}" target="_blank" rel="noopener" title="Avisar por WhatsApp" style="padding:0.32rem 0.6rem;border-radius:8px;background:#0b111d;color:#ccff00;font-size:0.75rem;font-weight:800;text-decoration:none;"><i class="fab fa-whatsapp"></i> Avisar</a>` : '<span style="font-size:0.74rem;font-weight:800;color:#15803d;">En club</span>'}
            </div>
        `;
    }).join('') : '<div style="text-align:center;padding:1.5rem;color:#64748b;font-size:0.86rem;">No hay jugadores que coincidan con el filtro.</div>';
}
window.renderAdminCheckinList = renderAdminCheckinList;

function openAdminCheckinModal() {
    const existing = document.getElementById('admin-checkin-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'admin-checkin-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100060;background:rgba(11,17,29,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    overlay.innerHTML = `
        <div style="width:100%;max-width:560px;max-height:86vh;background:#ffffff;border-radius:18px;padding:1.1rem;display:flex;flex-direction:column;gap:0.8rem;box-shadow:0 24px 60px rgba(0,0,0,0.4);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                <div>
                    <h3 style="margin:0;font-size:1.05rem;font-weight:900;color:#0b111d;"><i class="fas fa-user-check" style="color:#16a34a;"></i> Check-in de Jugadores</h3>
                    <span id="admin-checkin-counter" style="font-size:0.78rem;font-weight:800;color:#64748b;"></span>
                </div>
                <button type="button" onclick="document.getElementById('admin-checkin-overlay')?.remove()" style="width:34px;height:34px;border-radius:10px;border:1px solid #e2e8f0;background:#f1f5f9;font-size:1.2rem;cursor:pointer;">&times;</button>
            </div>
            <div style="display:flex;gap:0.6rem;align-items:center;flex-wrap:wrap;">
                <input id="admin-checkin-search" type="text" placeholder="Buscar jugador..." oninput="renderAdminCheckinList()" style="flex:1;min-width:180px;padding:0.55rem 0.75rem;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;">
                <label style="display:inline-flex;align-items:center;gap:0.4rem;font-size:0.8rem;font-weight:700;color:#334155;cursor:pointer;">
                    <input id="admin-checkin-missing" type="checkbox" onchange="renderAdminCheckinList()"> Solo faltan por llegar
                </label>
            </div>
            <div id="admin-checkin-list" style="display:flex;flex-direction:column;gap:0.45rem;overflow-y:auto;padding-right:0.2rem;"></div>
        </div>
    `;
    document.body.appendChild(overlay);
    renderAdminCheckinList();
}
window.openAdminCheckinModal = openAdminCheckinModal;

function getTvDirectorConfig() {
    const def = {
        autoDirector: false,
        xmasEnabled: true,
        confettiEnabled: true,
        hypeEnabled: false,
        voiceEnabled: true,
        voiceEngine: 'edge',
        freeVoicePref: 'alvaro',
        voiceRate: 0.96,
        elevenApiKey: '',
        elevenVoiceId: 'w2aoLOMSUpDt3YQislu1,pVQ0CfaMVwhUv6LkPMew'
    };
    try {
        const saved = JSON.parse(localStorage.getItem('somospadel_tv_director_cfg') || '{}');
        const merged = { ...def, ...saved };
        if (!merged.elevenApiKey) merged.elevenApiKey = def.elevenApiKey;
        if (!merged.elevenVoiceId || merged.elevenVoiceId === 'KglpLPPtFuasQw8ztYdk' || merged.elevenVoiceId === 'pNInz6obpgDQGcFmaJgB' || merged.elevenVoiceId === '0S3rduRYZ2pLdVr2pJun') merged.elevenVoiceId = def.elevenVoiceId;
        return merged;
    }
    catch (_) { return def; }
}

const tvShowChannel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('somospadel_tv_show') : null;

function pushLocalTvSync(payload) {
    try {
        const isLocalHttp = (location.protocol === 'http:' && (
            location.hostname === 'localhost' ||
            location.hostname === '127.0.0.1' ||
            /^192\.168\./.test(location.hostname) ||
            /^10\./.test(location.hostname) ||
            /^172\.(1[6-9]|2\d|3[01])\./.test(location.hostname) ||
            location.hostname.endsWith('.local')
        ));
        if (!isLocalHttp) return;
        fetch('/api/tv-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).catch(() => {});
    } catch (_) {}
}

function saveTvDirectorConfig(partial) {
    const next = { ...getTvDirectorConfig(), ...partial, ts: Date.now() };
    localStorage.setItem('somospadel_tv_director_cfg', JSON.stringify(next));
    if (tvShowChannel) { try { tvShowChannel.postMessage({ type: 'cfg', data: next }); } catch (_) {} }
    pushLocalTvSync({ tvShowConfig: next });
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvShowConfig: next }).catch(() => {});
        }
    } catch (_) {}
    if (typeof showToast === 'function') showToast('Configuración de TV Show actualizada', 'success');
}
window.saveTvDirectorConfig = saveTvDirectorConfig;

let _lastTvDispatchSig = '';
let _lastTvDispatchAt = 0;

function dispatchTvShowEvent(payload) {
    const sig = `${payload?.title || ''}|${payload?.speakText || ''}`;
    const now = Date.now();
    if (sig === _lastTvDispatchSig && (now - _lastTvDispatchAt) < 1500) return;
    _lastTvDispatchSig = sig;
    _lastTvDispatchAt = now;

    const cfg = getTvDirectorConfig();
    const voiceCfg = {
        voiceEnabled: cfg.voiceEnabled !== false,
        voiceEngine: cfg.voiceEngine || 'free',
        freeVoicePref: cfg.freeVoicePref || 'alvaro',
        voiceRate: Number(cfg.voiceRate) || 0.96
    };
    const evt = { ...payload, voiceCfg, ts: now };
    localStorage.setItem('somospadel_tv_live_event', JSON.stringify(evt));
    if (tvShowChannel) { try { tvShowChannel.postMessage({ type: 'event', data: evt }); } catch (_) {} }
    pushLocalTvSync({ tvShowEvent: evt });
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvShowEvent: evt }).catch(() => {});
        }
    } catch (_) {}
    if (typeof showToast === 'function') showToast('📺 Señal enviada a la TV en directo', 'success');
}
window.dispatchTvShowEvent = dispatchTvShowEvent;

function clearTvShowBanner() {
    const evt = { clear: true, ts: Date.now() };
    localStorage.setItem('somospadel_tv_live_event', JSON.stringify(evt));
    if (tvShowChannel) { try { tvShowChannel.postMessage({ type: 'event', data: evt }); } catch (_) {} }
    pushLocalTvSync({ tvShowEvent: evt, announcement: null });
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvShowEvent: evt, announcement: null }).catch(() => {});
        }
    } catch (_) {}
    if (typeof showToast === 'function') showToast('🔇 Pantalla TV limpiada', 'info', 2000);
}
window.clearTvShowBanner = clearTvShowBanner;

function stopTvVoiceNow() {
    const evt = { stopVoice: true, ts: Date.now() };
    localStorage.setItem('somospadel_tv_live_event', JSON.stringify(evt));
    if (tvShowChannel) { try { tvShowChannel.postMessage({ type: 'event', data: evt }); } catch (_) {} }
    pushLocalTvSync({ tvShowEvent: evt });
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvShowEvent: evt }).catch(() => {});
        }
    } catch (_) {}
    if (typeof showToast === 'function') showToast('🔇 Locución detenida en la TV', 'info', 2000);
}
window.stopTvVoiceNow = stopTvVoiceNow;
function buildRealTvHighlightEvent(type) {
    const matches = Array.isArray(tournamentData?.matches) ? tournamentData.matches : [];
    const finished = matches.filter(m => m.status === 'finished');
    const pending = matches.filter(m => m.status !== 'finished' && m.status !== 'live')
        .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

    if (type === 'mvp') {
        const stats = {};
        finished.forEach(m => {
            const a = parseInt(m.scoreA) || 0, b = parseInt(m.scoreB) || 0;
            if (m.teamA) {
                stats[m.teamA] = stats[m.teamA] || { name: m.teamA, won: 0, gf: 0, cat: m.category || '' };
                stats[m.teamA].gf += a; if (a > b) stats[m.teamA].won++;
            }
            if (m.teamB) {
                stats[m.teamB] = stats[m.teamB] || { name: m.teamB, won: 0, gf: 0, cat: m.category || '' };
                stats[m.teamB].gf += b; if (b > a) stats[m.teamB].won++;
            }
        });
        const top = Object.values(stats).sort((x, y) => (y.won - x.won) || (y.gf - x.gf))[0];
        if (!top) return { kicker: '🔥 PAREJA ON FIRE', title: '¡AÚN SIN LÍDER!', sub: 'En cuanto acabe el primer partido aparecerá aquí el MVP real 🎾', duration: 6000 };
        return {
            kicker: `🔥 PAREJA ON FIRE · ${top.cat.toUpperCase()}`,
            title: top.name,
            sub: `🚀 ${top.won} victoria(s) · ${top.gf} juegos anotados · ¡Imparables!`,
            confetti: true,
            duration: 7000
        };
    }

    if (type === 'match') {
        let best = null, minDiff = 999;
        finished.forEach(m => {
            const d = Math.abs((parseInt(m.scoreA) || 0) - (parseInt(m.scoreB) || 0));
            if (d < minDiff) { minDiff = d; best = m; }
        });
        if (!best) return { kicker: '⚡ PARTIDAZO DE LA JORNADA', title: '¡PRIMEROS DUELOS EN MARCHA!', sub: 'El partido más igualado del torneo saldrá aquí en pantalla gigante 🎾', duration: 6000 };
        return {
            kicker: `⚡ PARTIDAZO DE LA JORNADA · ${(best.category || '').toUpperCase()}`,
            title: `${best.teamA} ${best.scoreA}-${best.scoreB} ${best.teamB}`,
            sub: `Puro espectáculo en ${best.court || 'pista'} · ¡Nivelazo en SomosPádel BCN! 🔥`,
            hot: true,
            duration: 7000
        };
    }

    // type === 'next'
    if (!pending.length) {
        return { kicker: '🏆 RECTA FINAL', title: '¡TODOS LOS TURNOS COMPLETADOS!', sub: 'Atentos a los cuadros finales y entrega de trofeos 🎾', confetti: true, duration: 6500 };
    }
    const extractCourtN = (c) => { const m = String(c || '').match(/\d+/); return m ? parseInt(m[0], 10) : 999; };
    const nextTime = pending[0].time || 'PRÓXIMO TURNO';
    const nextBatch = pending
        .filter(m => m.time === pending[0].time)
        .sort((a, b) => extractCourtN(a.court) - extractCourtN(b.court));
    const subHtml = nextBatch.map(m => `<div class="tv-show-court-item"><strong>${safeHtml(m.court || 'Pista')}:</strong> ${safeHtml(m.teamA)} vs ${safeHtml(m.teamB)}</div>`).join('');
    const speechParts = nextBatch.map(m => `${m.court || 'Pista'}, ${m.teamA}, contra ${m.teamB}.`).join(' ');
    return {
        kicker: `📢 LLAMADA A PISTA · TURNO ${nextTime}`,
        title: `¡JUGADORES DE LAS ${nextTime} A PISTA!`,
        subHtml,
        speakText: `Atención jugadores. Llamada a pista para el turno de las ${nextTime}. ${speechParts} Muchas gracias y buen partido.`,
        duration: Math.max(10000, Math.min(18000, nextBatch.length * 1400))
    };
}
window.triggerRealTvHighlight = function (type) {
    dispatchTvShowEvent(buildRealTvHighlightEvent(type));
};

const TV_MANUAL_PHASES = [
    { id: 'GRUPOS_1', start: 13 * 60,      end: 14 * 60 + 30, label: '1ª Fase de Grupos',   range: '13:00 - 14:30' },
    { id: 'GRUPOS_2', start: 14 * 60 + 30, end: 16 * 60,      label: '2ª Fase de Grupos',   range: '14:30 - 16:00' },
    { id: 'ELIM_1',   start: 16 * 60,      end: 16 * 60 + 30, label: 'Eliminatorias',       range: '16:00 - 16:30' },
    { id: 'ELIM_2',   start: 16 * 60 + 30, end: 17 * 60,      label: 'Eliminatorias',       range: '16:30 - 17:00' },
    { id: 'FINALES',  start: 17 * 60,      end: 18 * 60,      label: 'Gran Final',          range: '17:00 - 18:00' }
];

window.triggerManualPhaseCourtCall = function (phaseId) {
    const phase = TV_MANUAL_PHASES.find(p => p.id === phaseId);
    if (!phase) return;
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const extractCourtN = (c) => { const m = String(c || '').match(/\d+/); return m ? parseInt(m[0], 10) : 999; };
    const parseMins = (t) => {
        const mt = String(t || '').match(/(\d{1,2}):(\d{2})/);
        return mt ? parseInt(mt[1], 10) * 60 + parseInt(mt[2], 10) : -1;
    };

    const phaseMatches = matches
        .filter(m => {
            const mins = parseMins(m.time);
            return mins >= phase.start && mins < phase.end;
        })
        .sort((a, b) => (a.time || '').localeCompare(b.time || '') || extractCourtN(a.court) - extractCourtN(b.court));

    // Si hay varios horarios dentro de la franja, cogemos el primer turno pendiente (o el primero de la franja)
    let targetMatches = phaseMatches;
    let turnLabel = phase.range;
    if (phaseMatches.length > 0) {
        const firstPending = phaseMatches.find(m => m.status !== 'finished');
        const targetTime = (firstPending || phaseMatches[0]).time;
        if (targetTime) {
            targetMatches = phaseMatches
                .filter(m => m.time === targetTime)
                .sort((a, b) => extractCourtN(a.court) - extractCourtN(b.court));
            // Si en esta franja hay pistas (ej. Pista 13 y Pista 14 en 1ª Fase) cuyo primer partido es en otro horario de la misma franja, las incluimos también
            const includedCourts = new Set(targetMatches.map(m => extractCourtN(m.court)));
            phaseMatches.forEach(m => {
                const cNum = extractCourtN(m.court);
                if (!includedCourts.has(cNum)) {
                    includedCourts.add(cNum);
                    targetMatches.push(m);
                }
            });
            targetMatches.sort((a, b) => extractCourtN(a.court) - extractCourtN(b.court));
            turnLabel = `TURNO ${targetTime}`;
        }
    }

    if (!targetMatches.length) {
        dispatchTvShowEvent({
            kicker: `📢 LLAMADA A PISTA · ${phase.label.toUpperCase()} (${phase.range})`,
            title: `¡JUGADORES DE ${phase.label.toUpperCase()} A PISTA!`,
            sub: `Franja ${phase.range} · Consultad vuestra pista en pantalla 🎾`,
            speakText: `Atención jugadores. Llamada a pista para ${phase.label}, franja de ${phase.range}. Por favor, acudid a vuestras pistas.`,
            duration: 9000
        });
        return;
    }

    const firstTimeRef = targetMatches[0]?.time || '';
    const subHtml = targetMatches.map(m => {
        const timeTag = (m.time && firstTimeRef && m.time !== firstTimeRef) ? ` (${m.time})` : '';
        return `<div class="tv-show-court-item"><strong>${safeHtml(m.court || 'Pista')}${safeHtml(timeTag)}:</strong> ${safeHtml(m.teamA)} vs ${safeHtml(m.teamB)}</div>`;
    }).join('');
    const speechParts = targetMatches.map(m => `${m.court || 'Pista'}, ${m.teamA}, contra ${m.teamB}.`).join(' ');
    dispatchTvShowEvent({
        kicker: `📢 LLAMADA A PISTA · ${turnLabel} · ${phase.label.toUpperCase()}`,
        title: `¡${phase.label.toUpperCase()} A PISTA! (${targetMatches.length} PISTAS)`,
        subHtml,
        speakText: `Atención jugadores. Llamada a pista para ${phase.label}, ${turnLabel}. ${speechParts} Por favor, acudid a vuestras pistas. Buen partido.`,
        duration: Math.max(10000, Math.min(18000, targetMatches.length * 1400))
    });
};

const DEFAULT_TV_SHOW_MOMENTS = [
    {
        id: 'moment-fin-partido',
        cat: 'partido',
        kicker: '🚨 FIN DE TIEMPO',
        title: 'FIN DEL PARTIDO',
        sub: 'Terminad el punto en juego y apuntad el resultado en la hoja de la pista o comunicadlo al staff',
        speakText: 'Fin del partido. Por favor, terminad el punto en juego y apuntad el resultado en la hoja impresa de la pista o comunicadlo al staff de la organización.',
        horn: true,
        hot: true,
        confetti: false,
        voice: true,
        duration: 9000
    },
    {
        id: 'moment-ultimos-5',
        cat: 'partido',
        kicker: '⏱️ AVISO DE TIEMPO',
        title: 'ÚLTIMOS 5 MINUTOS DE PARTIDO',
        sub: 'Recta final del turno actual · ¡A darlo todo en pista!',
        speakText: 'Atención pistas. Entramos en los últimos cinco minutos del turno actual.',
        horn: false,
        hot: true,
        confetti: false,
        voice: true,
        duration: 7500
    },
    {
        id: 'moment-calentamiento',
        cat: 'partido',
        kicker: '🎾 INICIO DE TURNO',
        title: '3 MINUTOS DE CALENTAMIENTO Y ARRANCAMOS',
        sub: 'Todos los jugadores a sus pistas asignadas',
        speakText: 'Atención jugadores. Disponéis de tres minutos de calentamiento antes de comenzar los partidos. Mucha suerte a todos.',
        horn: false,
        hot: false,
        confetti: false,
        voice: true,
        duration: 8000
    },
    {
        id: 'moment-resultados-staff',
        cat: 'org',
        kicker: '📋 ORGANIZACIÓN',
        title: 'APUNTAD EL RESULTADO EN LA HOJA DE PISTA O AL STAFF',
        sub: 'Apuntad el resultado en la hoja impresa en la pista o comunicadlo al staff para actualizar la clasificación',
        speakText: 'Recordatorio de la organización. Al finalizar cada partido, por favor apuntad el resultado en la hoja impresa en la pista o comunicadlo al staff.',
        horn: false,
        hot: false,
        confetti: false,
        voice: true,
        duration: 8500
    },
    {
        id: 'moment-normativa-oro',
        cat: 'org',
        kicker: '⚖️ NORMATIVA DEL TORNEO',
        title: 'PUNTO DE ORO Y CAMBIO RÁPIDO DE PISTA',
        sub: 'En caso de 40 iguales se juega Punto de Oro · Agilizad los cambios de pista',
        speakText: 'Recordatorio de normativa. Todos los juegos con cuarenta iguales se resuelven con punto de oro. Os agradecemos agilizar los cambios de pista.',
        horn: false,
        hot: false,
        confetti: false,
        voice: true,
        duration: 8500
    },
    {
        id: 'moment-sorteo-breves',
        cat: 'show',
        kicker: '🎁 GRAN SORTEO OFICIAL',
        title: 'EL SORTEO SE REALIZARÁ EN BREVES',
        sub: '¡Acercaos a la carpa central y estad muy atentos a la pantalla!',
        speakText: 'Atención en todo el club. El gran sorteo de premios comenzará en unos minutos en la carpa central. Estad muy atentos.',
        horn: false,
        hot: false,
        confetti: true,
        voice: true,
        duration: 9000
    },
    {
        id: 'moment-trofeos',
        cat: 'show',
        kicker: '🏆 CEREMONIA DE CLAUSURA',
        title: 'ENTREGA DE TROFEOS Y FOTO OFICIAL',
        sub: 'Campeones, subcampeones y participantes en la carpa central',
        speakText: 'Atención jugadores y acompañantes. Vamos a dar comienzo a la entrega de trofeos y foto oficial del Quinto Open Somos Pádel Barcelona en la carpa central.',
        horn: false,
        hot: false,
        confetti: true,
        voice: true,
        duration: 9500
    },
    {
        id: 'moment-jamon-carpa',
        cat: 'club',
        kicker: '🍖 ZONA GASTRONÓMICA',
        title: 'DISPONEMOS DE JAMÓN EN NUESTRA CARPA',
        sub: '¡Pásate entre partidos y disfruta del mejor ambiente!',
        speakText: 'Aviso para todos los asistentes. Disponemos de jamón recién cortado en nuestra carpa central. Pasaos entre partidos a disfrutarlo.',
        horn: false,
        hot: false,
        confetti: true,
        voice: true,
        duration: 8500
    },
    {
        id: 'moment-redes-ig',
        cat: 'club',
        kicker: '📸 REDES SOCIALES',
        title: '¡SUBE TU STORY Y ETIQUETA A @SOMOSPADELBARCELONA_!',
        sub: 'Comparte los mejores momentos del 5º Open SomosPádel BCN',
        speakText: 'Comparte tus mejores fotos y vídeos del torneo etiquetando a Somos Pádel Barcelona en Instagram.',
        horn: false,
        hot: false,
        confetti: true,
        voice: true,
        duration: 8000
    },
    {
        id: 'moment-patrocinadores',
        cat: 'club',
        kicker: '🤝 COLABORADORES OFICIALES',
        title: 'GRACIAS A TODOS NUESTROS PATROCINADORES',
        sub: 'Su apoyo hace posible el 5º Open SomosPádel Barcelona',
        speakText: 'Desde la organización queremos agradecer a todos nuestros patrocinadores y colaboradores por hacer posible este Quinto Open Somos Pádel Barcelona.',
        horn: false,
        hot: false,
        confetti: true,
        voice: true,
        duration: 8500
    },
    {
        id: 'moment-qr-horarios',
        cat: 'org',
        kicker: '📲 APP DEL TORNEO EN DIRECTO',
        title: 'CONSULTA TU PRÓXIMA PISTA Y CLASIFICACIÓN EN EL QR',
        sub: 'Resultados y cruces actualizados al instante en tu móvil',
        speakText: 'Recordad que podéis consultar vuestra próxima pista, horarios y clasificación en tiempo real escaneando el código QR de la pantalla.',
        horn: false,
        hot: false,
        confetti: false,
        voice: true,
        duration: 8500
    },
    {
        id: 'moment-parking',
        cat: 'org',
        kicker: '🚗 AVISO URGENTE',
        title: 'AVISO DE PARKING · ACERCARSE A RECEPCIÓN',
        sub: 'Por favor, revisad que ningún vehículo obstaculice accesos',
        speakText: 'Atención, aviso de organización. Rogamos al propietario del vehículo mal estacionado que se acerque a recepción lo antes posible. Gracias.',
        horn: true,
        hot: true,
        confetti: false,
        voice: true,
        duration: 8500
    }
];

const TV_DIRECTOR_RUNDOWN = [
    { id: 'rd-welcome', time: '12:45', title: 'Bienvenida y Check-in', action: 'event', payload: { kicker: '🎾 BIENVENIDOS AL TORNEO', title: '¡BIENVENIDOS AL 5º OPEN SOMOSPÁDEL BCN!', sub: 'Pasad por la carpa de check-in y consultad vuestras pistas en el QR', speakText: 'Bienvenidos al Quinto Open Somos Pádel Barcelona. Por favor, pasad por la carpa de check in para confirmar vuestra llegada y consultar vuestra primera pista.', confetti: true, duration: 9000 } },
    { id: 'rd-rules', time: '12:55', title: 'Normativa Express', action: 'event', payload: { kicker: '⚖️ NORMATIVA OFICIAL', title: 'CALENTAMIENTO 3 MIN · PUNTO DE ORO', sub: 'Al acabar cada partido apuntad el resultado en la hoja impresa en la pista o comunicadlo al staff', speakText: 'Antes de empezar, recordatorio rápido de normativa. Tres minutos de calentamiento, punto de oro en cuarenta iguales, y al terminar cada partido apuntad el resultado en la hoja impresa en la pista o comunicadlo al staff.', duration: 9000 } },
    { id: 'rd-g1', time: '13:00', title: 'Llamada 1ª Fase Grupos', action: 'phase', phaseId: 'GRUPOS_1' },
    { id: 'rd-g2', time: '14:30', title: 'Llamada 2ª Fase Grupos', action: 'phase', phaseId: 'GRUPOS_2' },
    { id: 'rd-carpa', time: '15:15', title: 'Jamón, Carpa y Redes', action: 'event', payload: { kicker: '🍖 AMBIENTE EN EL CLUB', title: '¡PÁSATE POR LA CARPA Y SUBE TU STORY!', sub: 'Jamón recién cortado · Etiqueta a @somospadelbarcelona_', speakText: 'Gran ambiente en el club. Recordad que tenéis jamón en la carpa central y podéis compartir vuestros mejores momentos etiquetando a Somos Pádel Barcelona.', confetti: true, duration: 8500 } },
    { id: 'rd-e1', time: '16:00', title: 'Eliminatorias (Ronda 1)', action: 'phase', phaseId: 'ELIM_1' },
    { id: 'rd-e2', time: '16:30', title: 'Eliminatorias (Ronda 2)', action: 'phase', phaseId: 'ELIM_2' },
    { id: 'rd-final', time: '17:00', title: '🏆 Gran Final', action: 'phase', phaseId: 'FINALES' },
    { id: 'rd-sorteo', time: '17:45', title: '🎁 Gran Sorteo', action: 'event', payload: { kicker: '🎁 GRAN SORTEO OFICIAL', title: '¡EMPIEZA EL SORTEO EN LA CARPA CENTRAL!', sub: '¡Todos atentos, repartimos premios!', speakText: 'Atención en todo el club. Comienza el gran sorteo oficial en la carpa central. Acercaos todos, mucha suerte.', confetti: true, horn: true, duration: 9500 } },
    { id: 'rd-trofeos', time: '18:10', title: '🏆 Entrega de Trofeos', action: 'event', payload: { kicker: '🏆 CLAUSURA OFICIAL', title: '¡ENTREGA DE TROFEOS Y FOTO DE FAMILIA!', sub: 'Gracias a todos por hacer grande el 5º Open SomosPádel BCN', speakText: 'Llegamos al momento más esperado. Comienza la entrega de trofeos y la foto oficial de familia del Quinto Open Somos Pádel Barcelona. Enhorabuena a todos los participantes.', confetti: true, duration: 10000 } }
];

function getTvRundownDone() {
    try { return JSON.parse(localStorage.getItem('somospadel_tv_rundown_done') || '{}'); }
    catch (_) { return {}; }
}

window.runTvRundownItem = function (id) {
    const item = TV_DIRECTOR_RUNDOWN.find(x => x.id === id);
    if (!item) return;
    if (item.action === 'phase' && item.phaseId) {
        triggerManualPhaseCourtCall(item.phaseId);
    } else if (item.payload) {
        dispatchTvShowEvent(item.payload);
    }
    const done = getTvRundownDone();
    done[id] = true;
    localStorage.setItem('somospadel_tv_rundown_done', JSON.stringify(done));
    renderAdminTvControlView();
};

window.resetTvRundownDone = function () {
    localStorage.removeItem('somospadel_tv_rundown_done');
    renderAdminTvControlView();
};

const DEFAULT_TV_RAFFLE_PRIZES = [
    { id: 'pr-stat-mvp', name: '🥇 MVP DEL TORNEO · 2 camisetas Almezheir', winner: '', statType: 'mvp' },
    { id: 'pr-stat-revelacion', name: '🌟 PAREJA REVELACIÓN · 2 camisetas Almezheir', winner: '', statType: 'revelacion' },
    { id: 'pr-stat-favor', name: '🔥 PAREJA CON MÁS JUEGOS A FAVOR · 2 camisetas Almezheir', winner: '', statType: 'mas-favor' },
    { id: 'pr-stat-contra', name: '💪 PAREJA CON MENOS JUEGOS EN CONTRA · 2 camisetas Almezheir', winner: '', statType: 'menos-contra' },
    { id: 'pr-stat-partido', name: '💪 PAREJA CON MÁS JUEGOS EN UN PARTIDO · 2 camisetas Almezheir', winner: '', statType: 'mas-partido' },
    { id: 'pr-paletero-1', name: '🎾 Paletero (1/2)', winner: '' },
    { id: 'pr-paletero-2', name: '🎾 Paletero (2/2)', winner: '' },
    { id: 'pr-bravas-1', name: '🍟 Bravas + 2 refrescos (1/3)', winner: '' },
    { id: 'pr-bravas-2', name: '🍟 Bravas + 2 refrescos (2/3)', winner: '' },
    { id: 'pr-bravas-3', name: '🍟 Bravas + 2 refrescos (3/3)', winner: '' },
    { id: 'pr-toalla-1', name: '🎾 Toalla Babolat (1/4)', winner: '' },
    { id: 'pr-toalla-2', name: '🎾 Toalla Babolat (2/4)', winner: '' },
    { id: 'pr-toalla-3', name: '🎾 Toalla Babolat (3/4)', winner: '' },
    { id: 'pr-toalla-4', name: '🎾 Toalla Babolat (4/4)', winner: '' },
    { id: 'pr-impro-1', name: '🎭 Entradas teatro Impro Show (Entrada doble)', winner: '' },
    { id: 'pr-americana-1', name: '🏆 Americana Somos Pádel BCN gratis (1/2)', winner: '' },
    { id: 'pr-americana-2', name: '🏆 Americana Somos Pádel BCN gratis (2/2)', winner: '' },
    { id: 'pr-adidas-1', name: '🎾 Bote de pelotas Adidas (1/2)', winner: '' },
    { id: 'pr-adidas-2', name: '🎾 Bote de pelotas Adidas (2/2)', winner: '' },
    { id: 'pr-almezheir-1', name: '👕 Camiseta Almezheir (1/10)', winner: '' },
    { id: 'pr-almezheir-2', name: '👕 Camiseta Almezheir (2/10)', winner: '' },
    { id: 'pr-almezheir-3', name: '👕 Camiseta Almezheir (3/10)', winner: '' },
    { id: 'pr-almezheir-4', name: '👕 Camiseta Almezheir (4/10)', winner: '' },
    { id: 'pr-almezheir-5', name: '👕 Camiseta Almezheir (5/10)', winner: '' },
    { id: 'pr-almezheir-6', name: '👕 Camiseta Almezheir (6/10)', winner: '' },
    { id: 'pr-almezheir-7', name: '👕 Camiseta Almezheir (7/10)', winner: '' },
    { id: 'pr-almezheir-8', name: '👕 Camiseta Almezheir (8/10)', winner: '' },
    { id: 'pr-almezheir-9', name: '👕 Camiseta Almezheir (9/10)', winner: '' },
    { id: 'pr-almezheir-10', name: '👕 Camiseta Almezheir (10/10)', winner: '' },
    { id: 'pr-pasta-1', name: '🍝 Caja de pasta Dori Dori', winner: '' },
    { id: 'pr-masaje-1', name: '💆 Masaje de 30 minutos (1/2)', winner: '' },
    { id: 'pr-masaje-2', name: '💆 Masaje de 30 minutos (2/2)', winner: '' },
    { id: 'pr-jamon-top', name: '🍖 PALETILLA DE JAMÓN · PREMIO TOP FINAL', winner: '', isTop: true }
];

function getAlreadyAwardedTeams(prizesList, excludePrizeId = null) {
    const awarded = new Set();
    (prizesList || []).forEach(p => {
        if (!p || !p.winner || (excludePrizeId && p.id === excludePrizeId)) return;
        const rawTeam = String(p.winner).split('(')[0].trim();
        if (rawTeam) awarded.add(normalizeRafflePlayerKey(rawTeam));
    });
    return awarded;
}

function getAlreadyAwardedPlayers(prizesList, excludePrizeId = null) {
    const awarded = new Set();
    (prizesList || []).forEach(p => {
        if (!p || !p.winner || (excludePrizeId && p.id === excludePrizeId)) return;
        const rawTeam = String(p.winner).split('(')[0].trim();
        rawTeam.split('/').forEach(name => {
            const clean = name.trim();
            if (clean) awarded.add(clean);
        });
    });
    return awarded;
}

function computeSpecialAwardWinner(statType, excludeTeams = new Set(), excludePlayers = new Set()) {
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const finished = matches.filter(m => m && m.status === 'finished' && m.teamA && m.teamB && m.scoreA !== '' && m.scoreB !== '' && m.scoreA != null && m.scoreB != null);
    if (!finished.length) return null;

    const stats = new Map();
    const isValidTeam = (t) => t && !/^(TBD|Ganador|Perdedor|Falta|1º|2º|3º|4º|BYE)/i.test(String(t).trim());
    const ensureTeam = (name) => {
        if (!stats.has(name)) {
            stats.set(name, { name, played: 0, wins: 0, gf: 0, gc: 0, diff: 0, maxInMatch: 0, maxMatchScore: '', playoffWins: 0 });
        }
        return stats.get(name);
    };

    finished.forEach(m => {
        const sA = parseInt(m.scoreA, 10);
        const sB = parseInt(m.scoreB, 10);
        if (Number.isNaN(sA) || Number.isNaN(sB)) return;
        const tA = String(m.teamA).trim();
        const tB = String(m.teamB).trim();
        const isPlayoff = !!(m.stage && m.stage !== 'group');

        if (isValidTeam(tA)) {
            const st = ensureTeam(tA);
            st.played++;
            st.gf += sA;
            st.gc += sB;
            st.diff = st.gf - st.gc;
            if (sA > sB) { st.wins++; if (isPlayoff) st.playoffWins++; }
            if (sA > st.maxInMatch) { st.maxInMatch = sA; st.maxMatchScore = `${sA}-${sB}`; }
        }
        if (isValidTeam(tB)) {
            const st = ensureTeam(tB);
            st.played++;
            st.gf += sB;
            st.gc += sA;
            st.diff = st.gf - st.gc;
            if (sB > sA) { st.wins++; if (isPlayoff) st.playoffWins++; }
            if (sB > st.maxInMatch) { st.maxInMatch = sB; st.maxMatchScore = `${sB}-${sA}`; }
        }
    });

    const allList = Array.from(stats.values()).filter(t => t.played > 0);
    if (!allList.length) return null;

    // Excluir parejas que ya han ganado cualquier otro premio (estadístico o de sorteo)
    const eligible = allList.filter(t => {
        if (excludeTeams.has(normalizeRafflePlayerKey(t.name))) return false;
        const members = t.name.split('/').map(s => normalizeRafflePlayerKey(s)).filter(Boolean);
        if (members.some(m => excludePlayers.has(m))) return false;
        return true;
    });
    const list = eligible.length ? eligible : allList;

    const byMvp = [...list].sort((a, b) => (b.wins - a.wins) || (b.diff - a.diff) || (b.gf - a.gf));
    if (statType === 'mvp') {
        const top = byMvp[0];
        return { winner: top.name, detail: `${top.wins} victorias · ${top.gf} GF · dif. ${top.diff >= 0 ? '+' : ''}${top.diff}` };
    }
    if (statType === 'revelacion') {
        const topMvpAll = [...allList].sort((a, b) => (b.wins - a.wins) || (b.diff - a.diff) || (b.gf - a.gf))[0]?.name;
        const candidates = list.filter(t => t.name !== topMvpAll);
        const pool = candidates.length ? candidates : list;
        pool.sort((a, b) => (b.playoffWins - a.playoffWins) || ((b.wins / b.played) - (a.wins / a.played)) || (b.diff - a.diff) || (b.gf - a.gf));
        const top = pool[0];
        return { winner: top.name, detail: `${top.wins}/${top.played} victorias · dif. ${top.diff >= 0 ? '+' : ''}${top.diff}` };
    }
    if (statType === 'mas-favor') {
        const top = [...list].sort((a, b) => (b.gf - a.gf) || (b.diff - a.diff))[0];
        return { winner: top.name, detail: `${top.gf} juegos a favor en ${top.played} partidos` };
    }
    if (statType === 'menos-contra') {
        const minPlayed = list.some(t => t.played >= 2) ? 2 : 1;
        const pool = list.filter(t => t.played >= minPlayed);
        const top = [...pool].sort((a, b) => ((a.gc / a.played) - (b.gc / b.played)) || (a.gc - b.gc) || (b.played - a.played))[0];
        return { winner: top.name, detail: `Solo ${top.gc} juegos en contra en ${top.played} partidos` };
    }
    if (statType === 'mas-partido') {
        const top = [...list].sort((a, b) => (b.maxInMatch - a.maxInMatch) || (b.gf - a.gf))[0];
        return { winner: top.name, detail: `${top.maxInMatch} juegos en un partido (${top.maxMatchScore})` };
    }
    return null;
}

window.launchStatAwardPrize = function (prizeId) {
    const list = getTvRafflePrizes();
    const item = list.find(x => x.id === prizeId);
    if (!item || !item.statType) return;
    const excludeTeams = getAlreadyAwardedTeams(list, prizeId);
    const excludePlayers = new Set(Array.from(getAlreadyAwardedPlayers(list, prizeId)).map(s => normalizeRafflePlayerKey(s)));
    const calc = computeSpecialAwardWinner(item.statType, excludeTeams, excludePlayers);
    if (!calc) {
        if (typeof showToast === 'function') showToast('Aún no hay partidos finalizados para calcular esta estadística', 'error');
        return;
    }
    item.winner = `${calc.winner} (${calc.detail})`;
    saveTvRafflePrizes(list);
    renderTvRafflePrizesList();

    const cleanName = item.name.replace(/·.*$/, '').trim();
    dispatchTvShowEvent({
        kicker: `🏆 PREMIO ESTADÍSTICO · ${cleanName.toUpperCase()}`,
        title: calc.winner.toUpperCase(),
        sub: `${calc.detail} · Premio: 2 camisetas Almezheir 🏆`,
        speakText: `Premio especial del torneo. ${cleanName}. Enhorabuena a ${calc.winner}, con ${calc.detail}. Ganáis dos camisetas Almezheir. Por favor, acercaos a la carpa central a recoger vuestro premio.`,
        confetti: true,
        hot: true,
        duration: 12000
    });
};

window.loadOfficialTvRafflePrizes = function () {
    const total = DEFAULT_TV_RAFFLE_PRIZES.length;
    const statCount = DEFAULT_TV_RAFFLE_PRIZES.filter(p => p.statType).length;
    const raffleCount = total - statCount;
    if (!confirm(`¿Cargar la lista oficial completa de los ${total} premios (${statCount} estadísticos + ${raffleCount} de sorteo con la Paletilla de Jamón al final)?`)) return;
    const list = DEFAULT_TV_RAFFLE_PRIZES.map(p => ({ ...p }));
    saveTvRafflePrizes(list);
    renderTvRafflePrizesList();
    if (typeof showToast === 'function') showToast(`🎰 Lista oficial de ${total} premios cargada (${statCount} estadísticos + ${raffleCount} de sorteo)`, 'success');
};

function getTvRafflePrizes() {
    try {
        const raw = localStorage.getItem('somospadel_tv_raffle_prizes');
        if (!raw) return DEFAULT_TV_RAFFLE_PRIZES.map(p => ({ ...p }));
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            const isLegacyDemo = parsed.every(p => /^pr-[1-5]$/.test(String(p?.id || '')));
            if (!isLegacyDemo) {
                let changed = false;
                parsed.forEach(p => {
                    if (p && typeof p.name === 'string' && /\s*\+\s*sauna/i.test(p.name)) {
                        p.name = p.name.replace(/\s*\+\s*sauna/gi, '');
                        changed = true;
                    }
                });
                // Si faltan los 5 premios estadísticos al principio, añadirlos automáticamente
                const hasStatAwards = parsed.some(p => p && p.statType);
                if (!hasStatAwards && parsed.some(p => p && p.id === 'pr-paletero-1')) {
                    const statItems = DEFAULT_TV_RAFFLE_PRIZES.filter(p => p.statType).map(p => ({ ...p }));
                    parsed.unshift(...statItems);
                    changed = true;
                }
                if (changed) saveTvRafflePrizes(parsed);
                return parsed;
            }
            const official = DEFAULT_TV_RAFFLE_PRIZES.map(p => ({ ...p }));
            saveTvRafflePrizes(official);
            return official;
        }
    } catch (_) {}
    return DEFAULT_TV_RAFFLE_PRIZES.map(p => ({ ...p }));
}

function saveTvRafflePrizes(list) {
    localStorage.setItem('somospadel_tv_raffle_prizes', JSON.stringify(list));
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvRafflePrizes: list }).catch(() => {});
        }
    } catch (_) {}
}

function normalizeRafflePlayerKey(name) {
    return String(name || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function getAllTournamentPlayersForRaffle() {
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const playerMap = new Map();
    const hasAccent = (str) => /[\u00C0-\u024F]/.test(str);
    const addTeamStr = (t) => {
        if (!t) return;
        String(t).split('/').forEach(p => {
            const name = p.replace(/\s+/g, ' ').trim();
            if (name && name.length > 2 && !/^(TBD|Ganador|Perdedor|Falta|1º|2º|3º|4º|BYE)/i.test(name)) {
                const key = normalizeRafflePlayerKey(name);
                if (!playerMap.has(key)) {
                    playerMap.set(key, name);
                } else if (!hasAccent(playerMap.get(key)) && hasAccent(name)) {
                    playerMap.set(key, name);
                }
            }
        });
    };
    matches.forEach(m => { addTeamStr(m.teamA); addTeamStr(m.teamB); });
    if (typeof RAW_TEAMS !== 'undefined' && RAW_TEAMS) {
        Object.values(RAW_TEAMS).forEach(catGroups => {
            Object.values(catGroups || {}).forEach(playersArr => {
                if (Array.isArray(playersArr)) playersArr.forEach(p => addTeamStr(p));
            });
        });
    }
    return Array.from(playerMap.values()).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
}

function renderTvRafflePrizesList() {
    const container = document.getElementById('tv-raffle-prizes-list');
    const countEl = document.getElementById('tv-raffle-players-count');
    const allPlayers = getAllTournamentPlayersForRaffle();
    const prizes = getTvRafflePrizes();
    const alreadyWonLower = new Set(Array.from(getAlreadyAwardedPlayers(prizes)).map(s => normalizeRafflePlayerKey(s)));
    const eligibleCount = allPlayers.filter(p => !alreadyWonLower.has(normalizeRafflePlayerKey(p))).length;

    if (countEl) {
        const statCount = prizes.filter(p => p.statType).length;
        const raffleCount = prizes.length - statCount;
        const awardedCount = prizes.filter(p => p.winner).length;
        countEl.textContent = `🎁 ${prizes.length} premios (${statCount} estadísticos + ${raffleCount} de sorteo) · ${awardedCount}/${prizes.length} entregados · 👥 ${eligibleCount} de ${allPlayers.length} jugadores/as en el bombo`;
    }
    if (!container) return;
    if (!prizes.length) {
        container.innerHTML = `<div style="text-align:center;padding:0.9rem;color:#94a3b8;font-size:0.76rem;border:1px dashed #334155;border-radius:10px;">No hay premios en la lista. Añade el primero arriba.</div>`;
        return;
    }
    container.innerHTML = prizes.map((p, idx) => {
        const safeId = safeHtml(p.id).replace(/'/g, "\\'");
        const isTop = !!(p.isTop || /paletilla|jam[oó]n/i.test(p.name));
        const isStat = !!p.statType;
        const excludePlayersLower = new Set(Array.from(getAlreadyAwardedPlayers(prizes, p.id)).map(s => normalizeRafflePlayerKey(s)));
        const autoPreview = isStat && !p.winner ? computeSpecialAwardWinner(p.statType, getAlreadyAwardedTeams(prizes, p.id), excludePlayersLower) : null;
        const borderCol = p.winner ? 'rgba(34,197,94,0.45)' : (isTop ? 'rgba(250,204,21,0.75)' : (isStat ? 'rgba(56,189,248,0.45)' : 'rgba(255,255,255,0.14)'));
        const bgCol = p.winner ? 'rgba(22,163,74,0.16)' : (isTop ? 'rgba(250,204,21,0.14)' : (isStat ? 'rgba(56,189,248,0.08)' : 'rgba(255,255,255,0.06)'));
        return `
            <div class="raffle-prize-card" style="border:1px solid ${borderCol};background:${bgCol};">
                <div style="min-width:0;">
                    <div class="raffle-prize-name" style="color:${isTop ? '#fde047' : '#fff'};">${idx + 1}. ${safeHtml(p.name)}</div>
                    ${p.winner
                        ? `<div class="raffle-prize-sub" style="font-weight:800;color:#86efac;">🎉 Ganador/a: ${safeHtml(p.winner)}</div>`
                        : (isStat
                            ? `<div class="raffle-prize-sub" style="color:#7dd3fc;">${autoPreview ? `📊 Líder actual: ${safeHtml(autoPreview.winner)} (${safeHtml(autoPreview.detail)})` : '📊 Se calcula automáticamente con los resultados del torneo'}</div>`
                            : `<div class="raffle-prize-sub" style="color:${isTop ? '#fef08a' : '#94a3b8'};">${isTop ? '⭐ Último en sortear · Premio más TOP' : 'Pendiente de sortear'}</div>`)}
                </div>
                <div class="raffle-prize-actions">
                    ${isStat
                        ? `<button type="button" class="raffle-main-btn" onclick="launchStatAwardPrize('${safeId}')" style="background:${p.winner ? '#334155' : '#38bdf8'};color:${p.winner ? '#e2e8f0' : '#0b111d'};">${p.winner ? '🏆 Re-lanzar' : '📊 Lanzar a TV'}</button>`
                        : `<button type="button" class="raffle-main-btn" onclick="launchTvLiveRaffle('${safeId}')" style="background:${p.winner ? '#334155' : '#ccff00'};color:${p.winner ? '#e2e8f0' : '#0b111d'};">${p.winner ? '🎲 Re-sortear' : '🎰 Sortear'}</button>`}
                    ${!isStat && p.winner ? `<button type="button" class="raffle-icon-btn" onclick="replayPrizeTvRaffle('${safeId}', false)" title="Repetir animación con este ganador" style="border:1px solid rgba(204,255,0,0.45);background:rgba(204,255,0,0.14);color:#ccff00;">🔁</button>
                    <button type="button" class="raffle-icon-btn" onclick="replayPrizeTvRaffle('${safeId}', true)" title="Descargar vídeo de este sorteo" style="border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.16);color:#7dd3fc;">📥</button>` : ''}
                    <button type="button" class="raffle-icon-btn" onclick="editTvRafflePrize('${safeId}')" title="Editar premio" style="border:1px solid #475569;background:#1e293b;color:#fff;">✏️</button>
                    <button type="button" class="raffle-icon-btn" onclick="deleteTvRafflePrize('${safeId}')" title="Borrar premio" style="border:1px solid rgba(248,113,113,0.45);background:rgba(239,68,68,0.16);color:#fecaca;">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

window.addTvRafflePrize = function () {
    const input = document.getElementById('tv-raffle-prize');
    const name = (input?.value || '').trim();
    if (!name) {
        if (typeof showToast === 'function') showToast('Escribe el nombre del premio primero', 'error');
        return;
    }
    const list = getTvRafflePrizes();
    list.push({ id: 'pr-' + Date.now(), name, winner: '' });
    saveTvRafflePrizes(list);
    if (input) input.value = '';
    renderTvRafflePrizesList();
};

window.editTvRafflePrize = function (id) {
    const list = getTvRafflePrizes();
    const item = list.find(x => x.id === id);
    if (!item) return;
    const next = prompt('Editar nombre del premio:', item.name);
    if (next && next.trim()) {
        item.name = next.trim();
        saveTvRafflePrizes(list);
        renderTvRafflePrizesList();
    }
};

window.deleteTvRafflePrize = function (id) {
    const list = getTvRafflePrizes().filter(x => x.id !== id);
    saveTvRafflePrizes(list);
    renderTvRafflePrizesList();
};

window.shareTvRafflePrizesWhatsApp = function () {
    const prizes = getTvRafflePrizes();
    if (!prizes.length) {
        if (typeof showToast === 'function') showToast('No hay premios en la lista para compartir', 'error');
        return;
    }

    const isTopPrize = (p) => !!(p.isTop || /paletilla|jam[oó]n/i.test(p.name));
    const statPrizes = prizes.filter(p => !!p.statType && !isTopPrize(p));
    const normalPrizes = prizes.filter(p => !p.statType && !isTopPrize(p));
    const topPrizes = prizes.filter(p => isTopPrize(p));

    const sections = [];
    sections.push(
        `🎰 *¡GRAN SORTEO OFICIAL!* 🏆\n` +
        `🎾 *5º Open SomosPádel BCN*\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎁 *${prizes.length} PREMIOS EN JUEGO*`
    );

    let counter = 1;
    if (statPrizes.length) {
        const lines = statPrizes.map(p => `${counter++}. ${p.name}`);
        sections.push(`📊 *PREMIOS ESPECIALES*\n` + lines.join('\n'));
    }

    if (normalPrizes.length) {
        const lines = normalPrizes.map(p => `${counter++}. ${p.name}`);
        sections.push(`🎲 *PREMIOS DEL SORTEO*\n` + lines.join('\n'));
    }

    if (topPrizes.length) {
        const lines = topPrizes.map(p => `${counter++}. ${p.name} ⭐`);
        sections.push(`🌟 *GRAN PREMIO FINAL TOP*\n` + lines.join('\n'));
    }

    sections.push(`━━━━━━━━━━━━━━━━━━\n🍀 *¡Mucha suerte a todos y todas!* 🔥🎾`);

    const msg = sections.join('\n\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).catch(() => {});
    }
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (typeof showToast === 'function') {
        showToast(`Lista de ${prizes.length} premios lista para WhatsApp (y copiada al portapapeles)`, 'success', 3500);
    }
};

window.shareTvRaffleWinnersWhatsApp = function () {
    const prizes = getTvRafflePrizes();
    const awarded = prizes.filter(p => p && p.winner && String(p.winner).trim());
    if (!awarded.length) {
        if (typeof showToast === 'function') showToast('Aún no hay ganadores sorteados para compartir', 'error');
        return;
    }

    const isTopPrize = (p) => !!(p.isTop || /paletilla|jam[oó]n/i.test(p.name));
    const statWinners = awarded.filter(p => !!p.statType && !isTopPrize(p));
    const normalWinners = awarded.filter(p => !p.statType && !isTopPrize(p));
    const topWinners = awarded.filter(p => isTopPrize(p));
    const pendingCount = prizes.length - awarded.length;

    const sections = [];
    sections.push(
        `🏆 *¡GANADORES DEL GRAN SORTEO!* 🎉\n` +
        `🎾 *5º Open SomosPádel BCN*\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎁 *${awarded.length} de ${prizes.length} premios entregados*`
    );

    if (statWinners.length) {
        const lines = statWinners.map((p, i) => `${i + 1}. ${p.name}\n   🏅 *${p.winner}*`);
        sections.push(`📊 *PREMIOS ESPECIALES*\n` + lines.join('\n'));
    }

    if (normalWinners.length) {
        const lines = normalWinners.map((p, i) => `${i + 1}. ${p.name}\n   🎉 *${p.winner}*`);
        sections.push(`🎲 *PREMIOS DEL SORTEO*\n` + lines.join('\n'));
    }

    if (topWinners.length) {
        const lines = topWinners.map(p => `${p.name} ⭐\n   👑 *${p.winner}*`);
        sections.push(`🌟 *GRAN PREMIO FINAL TOP*\n` + lines.join('\n'));
    }

    sections.push(`━━━━━━━━━━━━━━━━━━\n👏 *¡Enhorabuena a todos los ganadores y gracias por venir!* 🔥🎾`);

    const msg = sections.join('\n\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).catch(() => {});
    }
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (typeof showToast === 'function') {
        const extra = pendingCount > 0 ? ` (quedan ${pendingCount} pendientes)` : ' (¡todos completos!)';
        showToast(`🏆 ${awarded.length} ganadores listos para WhatsApp${extra}`, 'success', 4000);
    }
};

window.resetTvRaffleWinners = function () {
    const current = getTvRafflePrizes();
    const awardedCount = current.filter(p => p.winner).length;
    if (awardedCount > 0 && !confirm(`¿Reiniciar el bombo y borrar los ${awardedCount} ganador(es) ya sorteados?`)) return;
    const list = current.map(p => ({ ...p, winner: '' }));
    saveTvRafflePrizes(list);
    renderTvRafflePrizesList();
    if (typeof showToast === 'function') showToast('Bombo reiniciado: todos los jugadores vuelven a entrar', 'info');
};

let _lastRafflePayload = (() => {
    try { return JSON.parse(localStorage.getItem('somospadel_tv_last_raffle') || 'null'); } catch (_) { return null; }
})();

window.launchTvLiveRaffle = function (prizeId = null) {
    const list = getTvRafflePrizes();
    let prizeObj = prizeId ? list.find(x => x.id === prizeId) : null;
    const prizeName = prizeObj ? prizeObj.name : ((document.getElementById('tv-raffle-prize')?.value || '').trim() || 'PREMIO OFICIAL SOMOSPÁDEL');
    const allPlayers = getAllTournamentPlayersForRaffle();
    if (!allPlayers.length) {
        if (typeof showToast === 'function') showToast('No hay jugadores cargados para el sorteo', 'error');
        return;
    }
    const alreadyWonLower = new Set(Array.from(getAlreadyAwardedPlayers(list, prizeId)).map(s => normalizeRafflePlayerKey(s)));
    let pool = allPlayers.filter(p => !alreadyWonLower.has(normalizeRafflePlayerKey(p)));
    if (!pool.length) pool = allPlayers;

    const winner = pool[Math.floor(Math.random() * pool.length)];
    if (prizeObj) {
        prizeObj.winner = winner;
        saveTvRafflePrizes(list);
        renderTvRafflePrizesList();
    }
    _lastRafflePayload = {
        raffle: true,
        prize: prizeName,
        participants: pool,
        winner,
        title: `SORTEO: ${prizeName} -> ${winner}`
    };
    try { localStorage.setItem('somospadel_tv_last_raffle', JSON.stringify(_lastRafflePayload)); } catch (_) {}
    dispatchTvShowEvent(_lastRafflePayload);
    if (typeof showToast === 'function') showToast(`🎰 Sorteo "${prizeName}" · Ganador/a: ${winner}`, 'success', 4500);
};

function recordAndDownloadRaffleVideoDirect(payload) {
    if (!payload || !payload.winner) return;
    const pool = Array.isArray(payload.participants) && payload.participants.length ? payload.participants : [payload.winner];
    const winner = payload.winner;
    const winnerIdx = Math.max(0, pool.indexOf(winner));
    const prize = payload.prize || 'SORTEO OFICIAL';

    // Canvas 16:9 HD (1280x720) idéntico a la pantalla TV (Ruleta + LIVE CAM 2 Plano Detalle)
    const recCanvas = document.createElement('canvas');
    recCanvas.width = 1280;
    recCanvas.height = 720;
    recCanvas.style.cssText = 'position:fixed;left:-9999px;top:0;pointer-events:none;';
    document.body.appendChild(recCanvas);
    const recCtx = recCanvas.getContext('2d');

    const wheelCanvas = document.createElement('canvas');
    wheelCanvas.width = 840;
    wheelCanvas.height = 840;
    const wCtx = wheelCanvas.getContext('2d');

    const zoomCanvas = document.createElement('canvas');
    zoomCanvas.width = 460;
    zoomCanvas.height = 390;
    const zCtx = zoomCanvas.getContext('2d');

    const canDrawImgSafely = Boolean(window.SOMOSPADEL_LOGO_DATA_URL) || location.protocol !== 'file:';
    const logoImg = new Image();
    if (canDrawImgSafely) {
        if (!window.SOMOSPADEL_LOGO_DATA_URL) logoImg.crossOrigin = 'anonymous';
        logoImg.src = window.SOMOSPADEL_LOGO_DATA_URL || 'logo-somospadel-bcn.png';
    }

    const palette = [
        { bg: '#ccff00', fg: '#0b111d' },
        { bg: '#0ea5e9', fg: '#ffffff' },
        { bg: '#f97316', fg: '#ffffff' },
        { bg: '#ec4899', fg: '#ffffff' },
        { bg: '#10b981', fg: '#ffffff' },
        { bg: '#8b5cf6', fg: '#ffffff' },
        { bg: '#facc15', fg: '#0b111d' }
    ];

    const drawWheel = (angleRad, ledPhase, highlightIdx) => {
        const w = 840, h = 840, cx = 420, cy = 420, outerR = 414, r = 388;
        const n = pool.length, slice = (Math.PI * 2) / n;
        wCtx.clearRect(0, 0, w, h);
        wCtx.save();
        wCtx.translate(cx, cy);
        wCtx.beginPath();
        wCtx.arc(0, 0, outerR, 0, Math.PI * 2);
        wCtx.fillStyle = '#0b111d';
        wCtx.fill();
        wCtx.strokeStyle = '#ccff00';
        wCtx.lineWidth = 5;
        wCtx.stroke();

        for (let k = 0; k < 24; k++) {
            const a = (k / 24) * Math.PI * 2;
            const isLit = (k + ledPhase) % 2 === 0;
            wCtx.beginPath();
            wCtx.arc(Math.cos(a) * (outerR - 13), Math.sin(a) * (outerR - 13), isLit ? 7.5 : 5, 0, Math.PI * 2);
            wCtx.fillStyle = isLit ? '#ccff00' : 'rgba(255,255,255,0.35)';
            wCtx.fill();
        }

        wCtx.rotate(angleRad);
        const fontSize = Math.max(12, Math.min(26, Math.floor(520 / n)));
        wCtx.font = `900 ${fontSize}px system-ui, sans-serif`;
        wCtx.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
            const startA = i * slice, endA = startA + slice;
            const col = i === highlightIdx ? { bg: '#ccff00', fg: '#0b111d' } : palette[i % palette.length];
            wCtx.beginPath();
            wCtx.moveTo(0, 0);
            wCtx.arc(0, 0, r, startA, endA);
            wCtx.closePath();
            wCtx.fillStyle = col.bg;
            wCtx.fill();
            wCtx.strokeStyle = '#0b111d';
            wCtx.lineWidth = 1.8;
            wCtx.stroke();

            wCtx.save();
            wCtx.rotate(startA + slice / 2);
            wCtx.fillStyle = col.fg;
            wCtx.textAlign = 'right';
            const txt = String(pool[i] || '');
            wCtx.fillText(txt.length > 17 ? txt.slice(0, 16) + '…' : txt, r - 18, 0);
            wCtx.restore();
        }
        wCtx.restore();

        // Centro fijo con logo (o emblema vectorial HD si está en file://)
        wCtx.save();
        wCtx.translate(cx, cy);
        wCtx.beginPath();
        wCtx.arc(0, 0, 78, 0, Math.PI * 2);
        wCtx.fillStyle = '#ccff00';
        wCtx.fill();
        wCtx.beginPath();
        wCtx.arc(0, 0, 72, 0, Math.PI * 2);
        wCtx.fillStyle = '#0b111d';
        wCtx.fill();
        if (canDrawImgSafely && logoImg.complete && logoImg.naturalWidth > 0) {
            wCtx.save();
            wCtx.beginPath();
            wCtx.arc(0, 0, 68, 0, Math.PI * 2);
            wCtx.clip();
            wCtx.drawImage(logoImg, -68, -68, 136, 136);
            wCtx.restore();
        } else {
            wCtx.fillStyle = '#ccff00';
            wCtx.font = '900 20px system-ui, sans-serif';
            wCtx.textAlign = 'center';
            wCtx.fillText('SOMOS', 0, -14);
            wCtx.fillStyle = '#ffffff';
            wCtx.fillText('PÁDEL', 0, 10);
            wCtx.fillStyle = '#ccff00';
            wCtx.font = '900 14px system-ui, sans-serif';
            wCtx.fillText('BCN', 0, 32);
        }
        wCtx.restore();
    };

    const drawZoomCam = (angleRad, progressT, isFinished) => {
        const w = zoomCanvas.width, h = zoomCanvas.height;
        const n = pool.length;
        if (!n) return;
        const slice = (Math.PI * 2) / n;
        const norm = (((-Math.PI / 2 - angleRad) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const exactPos = norm / slice;
        const baseIdx = Math.floor(exactPos);
        const frac = exactPos - baseIdx;

        zCtx.clearRect(0, 0, w, h);
        zCtx.fillStyle = '#070b14';
        zCtx.fillRect(0, 0, w, h);

        const slotH = 74;
        const centerY = h / 2 + 12;
        for (let offset = -4; offset <= 4; offset++) {
            const idx = ((baseIdx + offset) % n + n) % n;
            const dy = (offset - (frac - 0.5)) * slotH;
            const y = centerY + dy;
            if (y < -slotH || y > h + slotH) continue;

            const distNorm = Math.min(1, Math.abs(dy) / (h * 0.55));
            const scale = 1 - distNorm * 0.14;
            const alpha = Math.max(0.22, 1 - distNorm * 0.72);
            const boxW = (w - 44) * scale;
            const boxH = (slotH - 8) * scale;
            const x = (w - boxW) / 2;
            const topY = y - boxH / 2;
            const col = palette[idx % palette.length];
            const isCenter = Math.abs(dy) < slotH * 0.45;

            zCtx.save();
            zCtx.globalAlpha = alpha;
            zCtx.fillStyle = (isFinished && isCenter) ? '#ccff00' : col.bg;
            zCtx.beginPath();
            zCtx.roundRect(x, topY, boxW, boxH, 12);
            zCtx.fill();

            const grad = zCtx.createLinearGradient(0, topY, 0, topY + boxH);
            grad.addColorStop(0, 'rgba(255,255,255,0.28)');
            grad.addColorStop(0.5, 'rgba(255,255,255,0)');
            grad.addColorStop(1, 'rgba(0,0,0,0.22)');
            zCtx.fillStyle = grad;
            zCtx.fill();

            zCtx.lineWidth = isCenter ? 3.5 : 1.5;
            zCtx.strokeStyle = isCenter ? '#ffffff' : 'rgba(255,255,255,0.35)';
            zCtx.stroke();

            zCtx.fillStyle = (isFinished && isCenter) ? '#0b111d' : col.fg;
            zCtx.font = `900 ${Math.round(23 * scale)}px system-ui, -apple-system, sans-serif`;
            zCtx.textAlign = 'left';
            zCtx.textBaseline = 'middle';
            const label = String(pool[idx] || '');
            zCtx.fillText(label.length > 21 ? label.slice(0, 20) + '…' : label, x + 18, y);
            zCtx.restore();
        }

        const vig = zCtx.createLinearGradient(0, 0, 0, h);
        vig.addColorStop(0, 'rgba(7, 11, 20, 0.92)');
        vig.addColorStop(0.22, 'rgba(7, 11, 20, 0)');
        vig.addColorStop(0.78, 'rgba(7, 11, 20, 0)');
        vig.addColorStop(1, 'rgba(7, 11, 20, 0.92)');
        zCtx.fillStyle = vig;
        zCtx.fillRect(0, 0, w, h);

        // Bola 3D y triángulo indicador
        zCtx.save();
        const speed = Math.max(0, 1 - progressT);
        const bounceY = isFinished ? 0 : Math.sin(progressT * 95) * (6 * speed);
        const ballX = w - 48;
        const ballY = centerY + bounceY;
        const ballR = isFinished ? 19 : 16;

        zCtx.beginPath();
        zCtx.arc(ballX + 3, ballY + 5, ballR, 0, Math.PI * 2);
        zCtx.fillStyle = 'rgba(0,0,0,0.45)';
        zCtx.fill();

        const ballGrad = zCtx.createRadialGradient(ballX - 5, ballY - 5, 2, ballX, ballY, ballR);
        if (isFinished) {
            ballGrad.addColorStop(0, '#ffffff');
            ballGrad.addColorStop(0.45, '#eaff7b');
            ballGrad.addColorStop(1, '#a3e635');
        } else {
            ballGrad.addColorStop(0, '#ffffff');
            ballGrad.addColorStop(0.6, '#f1f5f9');
            ballGrad.addColorStop(1, '#94a3b8');
        }
        zCtx.beginPath();
        zCtx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
        zCtx.fillStyle = ballGrad;
        zCtx.fill();
        zCtx.lineWidth = 2;
        zCtx.strokeStyle = isFinished ? '#0b111d' : '#ffffff';
        zCtx.stroke();

        zCtx.fillStyle = '#ccff00';
        zCtx.beginPath();
        zCtx.moveTo(6, centerY - 12);
        zCtx.lineTo(24, centerY);
        zCtx.lineTo(6, centerY + 12);
        zCtx.closePath();
        zCtx.fill();

        // Etiqueta LIVE CAM 2 · PLANO DETALLE
        zCtx.fillStyle = 'rgba(11, 17, 29, 0.88)';
        zCtx.beginPath();
        zCtx.roundRect(16, 14, 232, 28, 14);
        zCtx.fill();
        zCtx.strokeStyle = 'rgba(255,255,255,0.18)';
        zCtx.lineWidth = 1;
        zCtx.stroke();
        zCtx.beginPath();
        zCtx.arc(31, 28, 5, 0, Math.PI * 2);
        zCtx.fillStyle = '#ef4444';
        zCtx.fill();
        zCtx.fillStyle = '#ffffff';
        zCtx.font = '800 13px system-ui, sans-serif';
        zCtx.textAlign = 'left';
        zCtx.textBaseline = 'middle';
        zCtx.fillText('LIVE CAM 2 · PLANO DETALLE', 43, 28);
        zCtx.restore();
    };

    const drawFrame = (angleRad, ledPhase, currentName, progressT, isFinished) => {
        drawWheel(angleRad, ledPhase, isFinished ? winnerIdx : -1);
        drawZoomCam(angleRad, progressT, isFinished);

        // Fondo oscuro exterior estilo TV
        const bgGrad = recCtx.createLinearGradient(0, 0, 1280, 720);
        bgGrad.addColorStop(0, '#0f172a');
        bgGrad.addColorStop(1, '#1e293b');
        recCtx.fillStyle = bgGrad;
        recCtx.fillRect(0, 0, 1280, 720);

        // Tarjeta blanca principal con borde volt (#ccff00)
        recCtx.save();
        recCtx.beginPath();
        recCtx.roundRect(68, 28, 1144, 664, 28);
        recCtx.fillStyle = '#ffffff';
        recCtx.fill();
        recCtx.lineWidth = 6;
        recCtx.strokeStyle = '#ccff00';
        recCtx.stroke();
        recCtx.restore();

        // Logo superior centrado
        recCtx.save();
        if (canDrawImgSafely && logoImg.complete && logoImg.naturalWidth > 0) {
            recCtx.beginPath();
            recCtx.arc(640, 68, 24, 0, Math.PI * 2);
            recCtx.clip();
            recCtx.drawImage(logoImg, 616, 44, 48, 48);
        } else {
            recCtx.beginPath();
            recCtx.arc(640, 68, 24, 0, Math.PI * 2);
            recCtx.fillStyle = '#ccff00';
            recCtx.fill();
            recCtx.fillStyle = '#0b111d';
            recCtx.font = '900 10px system-ui, sans-serif';
            recCtx.textAlign = 'center';
            recCtx.textBaseline = 'middle';
            recCtx.fillText('SP BCN', 640, 68);
        }
        recCtx.restore();

        // Pill volt: SORTEO EN DIRECTO / ¡GANADOR/A DEL SORTEO! · PREMIO
        const pillText = isFinished
            ? `🎉 ¡GANADOR/A DEL SORTEO! · ${String(prize).toUpperCase()}`
            : `🎰 SORTEO EN DIRECTO · ${String(prize).toUpperCase()}`;
        recCtx.save();
        recCtx.font = '900 17px system-ui, sans-serif';
        const pillW = Math.min(960, Math.max(460, recCtx.measureText(pillText).width + 52));
        recCtx.fillStyle = '#ccff00';
        recCtx.beginPath();
        recCtx.roundRect(640 - pillW / 2, 102, pillW, 34, 17);
        recCtx.fill();
        recCtx.fillStyle = '#0b111d';
        recCtx.textAlign = 'center';
        recCtx.textBaseline = 'middle';
        recCtx.fillText(pillText.length > 72 ? pillText.slice(0, 71) + '…' : pillText, 640, 119);
        recCtx.restore();

        // Nombre grande en cursiva negrita (idéntico a la TV)
        recCtx.save();
        recCtx.fillStyle = '#0b111d';
        recCtx.font = 'italic 900 52px system-ui, sans-serif';
        recCtx.textAlign = 'center';
        recCtx.textBaseline = 'middle';
        const bigName = String(currentName || '').toUpperCase();
        recCtx.fillText(bigName.length > 28 ? bigName.slice(0, 27) + '…' : bigName, 640, 178);
        recCtx.restore();

        // Ruleta a la izquierda con halo volt al ganar
        recCtx.save();
        if (isFinished) {
            recCtx.shadowColor = 'rgba(204, 255, 0, 0.55)';
            recCtx.shadowBlur = 28;
        }
        recCtx.drawImage(wheelCanvas, 165, 224, 410, 410);
        recCtx.restore();
        // Puntero volt arriba de la ruleta
        recCtx.save();
        recCtx.beginPath();
        recCtx.moveTo(354, 214);
        recCtx.lineTo(386, 214);
        recCtx.lineTo(370, 242);
        recCtx.closePath();
        recCtx.fillStyle = '#ccff00';
        recCtx.fill();
        recCtx.strokeStyle = '#0b111d';
        recCtx.lineWidth = 2.5;
        recCtx.stroke();
        recCtx.restore();

        // LIVE CAM 2 · PLANO DETALLE a la derecha con bordes redondeados y halo volt al ganar
        recCtx.save();
        recCtx.shadowColor = isFinished ? 'rgba(204, 255, 0, 0.65)' : 'rgba(15, 23, 42, 0.35)';
        recCtx.shadowBlur = isFinished ? 34 : 24;
        recCtx.shadowOffsetY = isFinished ? 0 : 10;
        recCtx.beginPath();
        recCtx.roundRect(625, 234, 460, 390, 20);
        recCtx.fillStyle = '#070b14';
        recCtx.fill();
        recCtx.restore();

        recCtx.save();
        recCtx.beginPath();
        recCtx.roundRect(625, 234, 460, 390, 20);
        recCtx.clip();
        recCtx.drawImage(zoomCanvas, 625, 234, 460, 390);
        recCtx.restore();

        recCtx.save();
        recCtx.beginPath();
        recCtx.roundRect(625, 234, 460, 390, 20);
        recCtx.lineWidth = isFinished ? 4 : 3;
        recCtx.strokeStyle = isFinished ? '#ccff00' : '#1e293b';
        recCtx.stroke();
        recCtx.restore();

        // Pie de tarjeta idéntico a la TV
        recCtx.save();
        recCtx.textAlign = 'center';
        recCtx.textBaseline = 'middle';
        if (isFinished) {
            recCtx.fillStyle = '#334155';
            recCtx.font = '800 23px system-ui, sans-serif';
            recCtx.fillText('¡Enhorabuena! Acércate a la carpa central a recoger tu premio 🏆', 640, 662);
        } else {
            recCtx.fillStyle = '#475569';
            recCtx.font = '800 23px system-ui, sans-serif';
            recCtx.fillText(`${pool.length} jugadores/as en el bombo · ¡Mucha suerte!`, 640, 662);
        }
        recCtx.restore();
    };

    const runMp4WebCodecsExport = async () => {
        if (canDrawImgSafely && !logoImg.complete) {
            await new Promise((res) => {
                logoImg.onload = res;
                logoImg.onerror = res;
                setTimeout(res, 500);
            });
        }
        if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || typeof Mp4Muxer === 'undefined') {
            recCanvas.remove();
            if (typeof showToast === 'function') showToast('Tu navegador no soporta exportación MP4 con vista previa. Usa Chrome o Edge actualizado.', 'error', 6000);
            return;
        }
        const width = 1280, height = 720, fps = 30;
        const bitrate = 6000000;
        const codecsToTry = ['avc1.42E028', 'avc1.420028', 'avc1.4d0028', 'avc1.640028'];
        let chosenCodec = null;
        for (const codec of codecsToTry) {
            try {
                const sup = await VideoEncoder.isConfigSupported({
                    codec,
                    width,
                    height,
                    bitrate,
                    framerate: fps,
                    latencyMode: 'realtime'
                });
                if (sup && sup.supported) { chosenCodec = codec; break; }
            } catch (_) {}
        }
        if (!chosenCodec) {
            recCanvas.remove();
            if (typeof showToast === 'function') showToast('No se encontró codificador H.264 compatible en este navegador.', 'error', 5000);
            return;
        }

        if (typeof showToast === 'function') showToast('🎬 Generando vídeo MP4 HD con audio y locutor...', 'info', 10000);

        const n = pool.length, slice = (Math.PI * 2) / n;
        const targetAngle = 6 * Math.PI * 2 + (-Math.PI / 2) - (winnerIdx * slice + slice / 2);
        const spinMs = 5500;
        let holdMs = 2500;
        const sampleRate = 48000;

        // Obtener la voz del locutor (Piper IA local /api/tts-free o ElevenLabs) para mezclarla en el MP4
        let voiceAudioBuf = null;
        try {
            const tvCfg = typeof getTvDirectorConfig === 'function' ? getTvDirectorConfig() : null;
            const apiKey = tvCfg && tvCfg.elevenApiKey ? String(tvCfg.elevenApiKey).trim() : '';
            const rawVid = tvCfg && tvCfg.elevenVoiceId ? String(tvCfg.elevenVoiceId).split(',')[0].trim() : 'w2aoLOMSUpDt3YQislu1';
            const freeVoice = (tvCfg && tvCfg.freeVoicePref) ? String(tvCfg.freeVoicePref).toLowerCase() : 'alvaro';
            const voiceRate = (tvCfg && tvCfg.voiceRate) ? Number(tvCfg.voiceRate) : 0.98;
            const useEleven = Boolean(tvCfg && tvCfg.voiceEngine === 'elevenlabs' && apiKey);
            const cleanPrizeForSpeech = String(prize || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/\(\d+\/\d+\)/g, '').trim();
            const speech = `Tenemos ganador del sorteo de ${cleanPrizeForSpeech}. Enhorabuena a ${winner}. Por favor, acércate a la carpa central a recoger tu premio.`;

            if (typeof OfflineAudioContext !== 'undefined') {
                let voiceArrBuf = null;
                const localBase = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? '' : 'http://localhost:8080';

                // 1) Voz local Piper IA (/api/tts-free) si no está forzado ElevenLabs
                if (!useEleven) {
                    try {
                        const rLocal = await fetch(`${localBase}/api/tts-free`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ text: speech, voice: freeVoice === 'auto' ? 'alvaro' : freeVoice, rate: voiceRate, silent: true })
                        });
                        if (rLocal.ok) voiceArrBuf = await rLocal.arrayBuffer();
                    } catch (_) {}
                }

                // 2) ElevenLabs si está configurado (o como respaldo si falló Piper)
                if (!voiceArrBuf && apiKey) {
                    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
                        try {
                            const r = await fetch('/api/tts', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ text: speech, apiKey, voiceId: rawVid })
                            });
                            if (r.ok) voiceArrBuf = await r.arrayBuffer();
                        } catch (_) {}
                    }
                    if (!voiceArrBuf) {
                        const r2 = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(rawVid)}`, {
                            method: 'POST',
                            headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' },
                            body: JSON.stringify({
                                text: speech,
                                model_id: 'eleven_flash_v2_5',
                                voice_settings: { stability: 0.42, similarity_boost: 0.82, style: 0.55, use_speaker_boost: true }
                            })
                        });
                        if (r2.ok) voiceArrBuf = await r2.arrayBuffer();
                    }
                }

                if (voiceArrBuf && voiceArrBuf.byteLength > 256) {
                    const tmpCtx = new OfflineAudioContext(2, sampleRate, sampleRate);
                    voiceAudioBuf = await tmpCtx.decodeAudioData(voiceArrBuf.slice(0));
                    holdMs = Math.max(2500, Math.ceil((1.2 + voiceAudioBuf.duration + 0.7) * 1000));
                }
            }
        } catch (vErr) {
            console.warn('No se pudo incrustar voz del locutor en MP4:', vErr);
        }

        const totalSec = (spinMs + holdMs) / 1000;
        const totalFrames = Math.round(totalSec * fps);
        const spinFrames = Math.round((spinMs / 1000) * fps);
        const frameDurUs = Math.round(1000000 / fps);

        // Pre-calcular instantes de tick para sintetizar el audio exacto de la TV (ticks + fanfarria + locutor)
        let canEncodeAudio = false;
        if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined' && typeof OfflineAudioContext !== 'undefined') {
            try {
                const aSup = await AudioEncoder.isConfigSupported({
                    codec: 'mp4a.40.2',
                    sampleRate,
                    numberOfChannels: 2,
                    bitrate: 128000
                });
                canEncodeAudio = Boolean(aSup && aSup.supported);
            } catch (_) {}
        }

        const target = new Mp4Muxer.ArrayBufferTarget();
        const muxerOpts = {
            target,
            video: { codec: 'avc', width, height },
            fastStart: 'in-memory',
            firstTimestampBehavior: 'offset'
        };
        if (canEncodeAudio) {
            muxerOpts.audio = { codec: 'aac', numberOfChannels: 2, sampleRate };
        }
        const muxer = new Mp4Muxer.Muxer(muxerOpts);

        let encodeErr = null;
        const encoder = new VideoEncoder({
            output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
            error: (e) => { encodeErr = e; }
        });
        encoder.configure({
            codec: chosenCodec,
            width,
            height,
            bitrate,
            framerate: fps,
            latencyMode: 'realtime',
            avc: { format: 'avc' }
        });

        let lastSliceIdx = -1, ledPhase = 0;
        const tickTimes = [];
        let lastTickSec = -1;

        try {
            for (let i = 0; i < totalFrames; i++) {
                if (encodeErr) throw encodeErr;
                if (i < spinFrames) {
                    const t = i / spinFrames;
                    const eased = 1 - Math.pow(1 - t, 4);
                    const curA = targetAngle * eased;
                    const norm = (((-Math.PI / 2 - curA) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                    const curIdx = Math.floor(norm / slice) % n;
                    if (curIdx !== lastSliceIdx) {
                        lastSliceIdx = curIdx;
                        ledPhase++;
                        const tSec = i / fps;
                        if (tSec - lastTickSec >= 0.045) {
                            tickTimes.push(tSec);
                            lastTickSec = tSec;
                        }
                    }
                    drawFrame(curA, ledPhase, pool[curIdx], t, false);
                } else {
                    const holdStep = Math.floor((i - spinFrames) / Math.round(fps * 0.18));
                    drawFrame(targetAngle, ledPhase + 1 + holdStep, winner, 1, true);
                }
                const vf = new VideoFrame(recCanvas, { timestamp: i * frameDurUs, duration: frameDurUs });
                encoder.encode(vf, { keyFrame: i % fps === 0 });
                vf.close();
                if (encoder.encodeQueueSize > 12 || i % 15 === 0) {
                    await new Promise(r => setTimeout(r, 0));
                }
            }
            await encoder.flush();
            encoder.close();

            // Sintetizar y codificar audio AAC (ticks de ruleta + fanfarria ganadora de la TV)
            if (canEncodeAudio) {
                const offlineCtx = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);
                // 1) Ticks de ruleta
                tickTimes.forEach((t0) => {
                    const osc = offlineCtx.createOscillator();
                    const g = offlineCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(920, t0);
                    osc.frequency.exponentialRampToValueAtTime(340, t0 + 0.03);
                    g.gain.setValueAtTime(0.14, t0);
                    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.035);
                    osc.connect(g);
                    g.connect(offlineCtx.destination);
                    osc.start(t0);
                    osc.stop(t0 + 0.04);
                });
                // 2) Fanfarria ganadora al detenerse
                const fanfareStart = spinMs / 1000;
                const master = offlineCtx.createGain();
                master.gain.value = 0.36;
                master.connect(offlineCtx.destination);
                const notes = [
                    { freq: 523.25, start: 0.00, dur: 0.16, vol: 0.55 },
                    { freq: 659.25, start: 0.13, dur: 0.16, vol: 0.60 },
                    { freq: 783.99, start: 0.26, dur: 0.18, vol: 0.65 },
                    { freq: 1046.50, start: 0.42, dur: 0.95, vol: 0.75 },
                    { freq: 783.99, start: 0.42, dur: 0.90, vol: 0.38 },
                    { freq: 659.25, start: 0.42, dur: 0.85, vol: 0.32 },
                    { freq: 1318.51, start: 0.52, dur: 0.75, vol: 0.28 },
                    { freq: 1567.98, start: 0.60, dur: 0.65, vol: 0.22 }
                ];
                notes.forEach(({ freq, start, dur, vol }) => {
                    const t0 = fanfareStart + start;
                    const osc = offlineCtx.createOscillator();
                    const osc2 = offlineCtx.createOscillator();
                    const env = offlineCtx.createGain();
                    const g2 = offlineCtx.createGain();
                    osc.type = 'triangle';
                    osc2.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t0);
                    osc2.frequency.setValueAtTime(freq * 2, t0);
                    g2.gain.value = 0.22;
                    env.gain.setValueAtTime(0.001, t0);
                    env.gain.linearRampToValueAtTime(vol, t0 + 0.02);
                    env.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
                    osc.connect(env);
                    osc2.connect(g2);
                    g2.connect(env);
                    env.connect(master);
                    osc.start(t0);
                    osc2.start(t0);
                    osc.stop(t0 + dur + 0.03);
                    osc2.stop(t0 + dur + 0.03);
                });

                // 3) Voz del locutor anunciando al ganador y que acuda a la carpa central
                if (voiceAudioBuf) {
                    const vSrc = offlineCtx.createBufferSource();
                    vSrc.buffer = voiceAudioBuf;
                    const vGain = offlineCtx.createGain();
                    vGain.gain.value = 1.0;
                    vSrc.connect(vGain);
                    vGain.connect(offlineCtx.destination);
                    vSrc.start(fanfareStart + 1.2);
                }

                const audioBuf = await offlineCtx.startRendering();
                let audioErr = null;
                const audioEncoder = new AudioEncoder({
                    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
                    error: (e) => { audioErr = e; }
                });
                audioEncoder.configure({
                    codec: 'mp4a.40.2',
                    sampleRate,
                    numberOfChannels: 2,
                    bitrate: 128000
                });

                const ch0 = audioBuf.getChannelData(0);
                const ch1 = audioBuf.getChannelData(1);
                const chunkFrames = 4096;
                for (let offset = 0; offset < audioBuf.length; offset += chunkFrames) {
                    if (audioErr) throw audioErr;
                    const frames = Math.min(chunkFrames, audioBuf.length - offset);
                    const planar = new Float32Array(frames * 2);
                    planar.set(ch0.subarray(offset, offset + frames), 0);
                    planar.set(ch1.subarray(offset, offset + frames), frames);
                    const ad = new AudioData({
                        format: 'f32-planar',
                        sampleRate,
                        numberOfFrames: frames,
                        numberOfChannels: 2,
                        timestamp: Math.round((offset / sampleRate) * 1000000),
                        data: planar
                    });
                    audioEncoder.encode(ad);
                    ad.close();
                }
                await audioEncoder.flush();
                audioEncoder.close();
            }

            muxer.finalize();
            recCanvas.remove();

            const blob = new Blob([target.buffer], { type: 'video/mp4' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const safeName = String(prize).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'premio';
            a.href = url;
            a.download = `sorteo-somospadel-${safeName}.mp4`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
            if (typeof showToast === 'function') showToast(`✅ Vídeo MP4 HD listo: sorteo-somospadel-${safeName}.mp4`, 'success', 4500);
        } catch (err) {
            recCanvas.remove();
            try { encoder.close(); } catch (_) {}
            if (typeof showToast === 'function') showToast('Error generando MP4: ' + (err.message || err), 'error', 5000);
        }
    };
    runMp4WebCodecsExport();
}

window.replayPrizeTvRaffle = function (prizeId, record = false) {
    const item = getTvRafflePrizes().find(x => x.id === prizeId);
    if (!item || !item.winner) return;
    const allPlayers = getAllTournamentPlayersForRaffle();
    const pool = allPlayers.includes(item.winner) ? allPlayers : [item.winner, ...allPlayers];
    _lastRafflePayload = {
        raffle: true,
        prize: item.name,
        participants: pool,
        winner: item.winner,
        title: `SORTEO: ${item.name} -> ${item.winner}`
    };
    try { localStorage.setItem('somospadel_tv_last_raffle', JSON.stringify(_lastRafflePayload)); } catch (_) {}
    if (record) {
        recordAndDownloadRaffleVideoDirect(_lastRafflePayload);
        return;
    }
    _lastTvDispatchAt = 0;
    dispatchTvShowEvent(_lastRafflePayload);
    if (typeof showToast === 'function') showToast(`🔁 Repitiendo ruleta de "${item.name}"`, 'info', 3000);
};

window.replayLastTvRaffle = function (record = false) {
    if (!_lastRafflePayload) {
        if (typeof showToast === 'function') showToast('Primero sortea un premio para poder repetirlo o descargarlo', 'info');
        return;
    }
    if (record) {
        recordAndDownloadRaffleVideoDirect(_lastRafflePayload);
        return;
    }
    _lastTvDispatchAt = 0;
    dispatchTvShowEvent(_lastRafflePayload);
    if (typeof showToast === 'function') showToast('🔁 Repitiendo animación de la ruleta en la TV', 'info', 3000);
};

window.launchTvChampionsPhotoBoard = function () {
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const finals = matches.filter(m => m.status === 'finished' && (m.stage === 'final' || /final/i.test(m.matchName || '')));
    const items = [];
    finals.forEach(m => {
        const a = parseInt(m.scoreA) || 0, b = parseInt(m.scoreB) || 0;
        const champ = a >= b ? m.teamA : m.teamB;
        const runner = a >= b ? m.teamB : m.teamA;
        items.push(`<div class="tv-show-court-item"><strong>🏆 ${safeHtml(m.category || 'FINAL')}:</strong> ${safeHtml(champ)} <span style="opacity:0.75;">(Subcampeones: ${safeHtml(runner)})</span></div>`);
    });
    dispatchTvShowEvent({
        kicker: '🏆 PALMARÉS OFICIAL · 5º OPEN SOMOSPÁDEL BCN',
        title: '¡ENHORABUENA CAMPEONES!',
        subHtml: items.length ? items.join('') : '',
        sub: items.length ? '' : '¡Gracias a todos por hacer grande el 5º Open SomosPádel Barcelona! 🎾',
        speakText: 'Enhorabuena a todos los campeones y participantes del Quinto Open Somos Pádel Barcelona. Os esperamos para la foto oficial.',
        confetti: true,
        sticky: true
    });
};

window.triggerSmartTimeSlotCall = function (timeSlot) {
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const extractCourtN = (c) => { const m = String(c || '').match(/\d+/); return m ? parseInt(m[0], 10) : 999; };
    const slotMatches = matches
        .filter(m => String(m.time || '').trim() === String(timeSlot).trim() && m.status !== 'finished')
        .sort((a, b) => extractCourtN(a.court) - extractCourtN(b.court));

    if (!slotMatches.length) {
        if (typeof showToast === 'function') showToast(`No quedan partidos pendientes en el turno ${timeSlot}`, 'info');
        return;
    }

    const stages = [...new Set(slotMatches.map(m => m.stage && m.stage !== 'group' ? (m.matchName || m.stage.toUpperCase()) : 'FASE DE GRUPOS'))];
    const stageLabel = stages.length === 1 ? stages[0] : 'SIGUIENTE TURNO';

    const subHtml = slotMatches.map(m =>
        `<div class="tv-show-court-item"><strong>${safeHtml(m.court || 'Pista')}:</strong> ${safeHtml(m.teamA)} vs ${safeHtml(m.teamB)}</div>`
    ).join('');
    const speechParts = slotMatches.map(m => `${m.court || 'Pista'}, ${m.teamA}, contra ${m.teamB}.`).join(' ');

    dispatchTvShowEvent({
        kicker: `📢 LLAMADA A PISTA · TURNO ${timeSlot} · ${stageLabel.toUpperCase()}`,
        title: `¡TURNO DE LAS ${timeSlot} A PISTA! (${slotMatches.length} PISTAS)`,
        subHtml,
        speakText: `Atención jugadores. Llamada a pista para el turno de las ${timeSlot}. ${speechParts} Por favor, acudid a vuestras pistas. Buen partido.`,
        duration: Math.max(10000, Math.min(20000, slotMatches.length * 1500))
    });
};

window.callSpecificCourtToTv = function (courtNum) {
    const n = parseInt(courtNum, 10);
    if (!n) return;
    const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const parseMatchTimeMins = (t) => {
        const mt = String(t || '').trim().match(/^(\d{1,2}):(\d{2})$/);
        return mt ? (parseInt(mt[1], 10) * 60 + parseInt(mt[2], 10)) : 999999;
    };
    const courtMatches = matches.filter(m => {
        const mt = String(m.court || '').match(/\d+/);
        return mt && parseInt(mt[0], 10) === n;
    }).sort((a, b) => parseMatchTimeMins(a.time) - parseMatchTimeMins(b.time));
    const target = courtMatches.find(m => m.status === 'live') || courtMatches.find(m => m.status !== 'finished');
    if (target) {
        dispatchTvShowEvent({
            kicker: `📢 LLAMADA DIRECTA · PISTA ${n}`,
            title: `¡JUGADORES DE PISTA ${n} A PISTA!`,
            sub: `${target.teamA} vs ${target.teamB}${target.time ? ` · Turno ${target.time}` : ''}`,
            speakText: `Atención, llamada directa a Pista ${n}. ${target.teamA}, contra ${target.teamB}. Por favor, acudid a Pista ${n}.`,
            hot: true,
            duration: 9000
        });
    } else {
        dispatchTvShowEvent({
            kicker: `📢 AVISO PISTA ${n}`,
            title: `¡ATENCIÓN JUGADORES DE PISTA ${n}!`,
            sub: 'Por favor, acudid a vuestra pista o a la mesa de organización',
            speakText: `Atención jugadores de Pista ${n}. Por favor, acudid a vuestra pista.`,
            duration: 8000
        });
    }
};

function getTvShowMoments() {
    try {
        const raw = localStorage.getItem('somospadel_tv_moments');
        if (!raw) return DEFAULT_TV_SHOW_MOMENTS.map(m => ({ ...m }));
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
    return DEFAULT_TV_SHOW_MOMENTS.map(m => ({ ...m }));
}

function saveTvShowMoments(list) {
    localStorage.setItem('somospadel_tv_moments', JSON.stringify(list));
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db) {
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(root).update({ ts: Date.now(), tvShowMoments: list }).catch(() => {});
        }
    } catch (_) {}
}

function renderTvShowMomentsList() {
    const container = document.getElementById('tvshow-moments-grid');
    if (!container) return;
    const moments = getTvShowMoments();
    if (!moments.length) {
        container.innerHTML = `<div style="text-align:center;padding:1.25rem;color:#64748b;font-size:0.82rem;border:1px dashed #cbd5e1;border-radius:12px;">No hay momentos guardados. Pulsa <strong>+ Nuevo Momento</strong> para crear uno o restaura los predeterminados.</div>`;
        return;
    }
    container.innerHTML = moments.map(m => {
        const badges = [
            m.horn ? '<span style="background:#fee2e2;color:#b91c1c;padding:2px 6px;border-radius:6px;font-size:0.68rem;font-weight:800;">🎺 Bocina</span>' : '',
            m.voice !== false ? '<span style="background:#e0f2fe;color:#0369a1;padding:2px 6px;border-radius:6px;font-size:0.68rem;font-weight:800;">🎙️ Voz</span>' : '',
            m.confetti ? '<span style="background:#fef9c3;color:#854d0e;padding:2px 6px;border-radius:6px;font-size:0.68rem;font-weight:800;">🎉 Confeti</span>' : '',
            m.hot ? '<span style="background:#ffedd5;color:#c2410c;padding:2px 6px;border-radius:6px;font-size:0.68rem;font-weight:800;">🔥 Urgente</span>' : ''
        ].filter(Boolean).join(' ');
        const safeId = safeHtml(m.id).replace(/'/g, "\\'");
        return `
            <div style="border:1px solid ${m.hot ? '#fca5a5' : '#e2e8f0'};background:${m.hot ? '#fff7f7' : '#f8fafc'};border-radius:12px;padding:0.7rem 0.8rem;display:flex;align-items:center;justify-content:space-between;gap:0.65rem;">
                <div style="min-width:0;flex:1;">
                    <div style="font-size:0.68rem;font-weight:900;color:#64748b;letter-spacing:0.04em;text-transform:uppercase;">${safeHtml(m.kicker || '📢 AVISO')}</div>
                    <div style="font-size:0.86rem;font-weight:900;color:#0b111d;line-height:1.25;margin-top:2px;">${safeHtml(m.title)}</div>
                    ${m.sub ? `<div style="font-size:0.74rem;color:#475569;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeHtml(m.sub)}</div>` : ''}
                    ${badges ? `<div style="display:flex;flex-wrap:wrap;gap:0.3rem;margin-top:0.35rem;">${badges}</div>` : ''}
                </div>
                <div style="display:flex;align-items:center;gap:0.35rem;flex-shrink:0;">
                    <button type="button" onclick="launchTvShowMoment('${safeId}', this)" title="Lanzar ahora en la TV" style="padding:0.48rem 0.78rem;border-radius:9px;border:none;background:#0b111d;color:#ccff00;font-weight:900;font-size:0.76rem;cursor:pointer;white-space:nowrap;">▶ Lanzar</button>
                    <button type="button" onclick="editTvShowMoment('${safeId}')" title="Editar momento" style="width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;cursor:pointer;">✏️</button>
                    <button type="button" onclick="deleteTvShowMoment('${safeId}')" title="Borrar momento" style="width:32px;height:32px;border-radius:8px;border:1px solid #fecaca;background:#fff;color:#dc2626;cursor:pointer;">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

window.launchTvShowMoment = function (id, btnEl) {
    const m = getTvShowMoments().find(x => x.id === id);
    if (!m) return;
    dispatchTvShowEvent({
        kicker: m.kicker || '📢 AVISO ORGANIZACIÓN',
        title: m.title,
        sub: m.sub || '5º Open SomosPádel Barcelona',
        hot: !!m.hot,
        confetti: !!m.confetti,
        horn: !!m.horn,
        speakText: m.voice !== false ? (m.speakText || m.title) : '',
        duration: Number(m.duration) || 8500
    });
    if (btnEl) {
        const prev = btnEl.innerHTML;
        btnEl.innerHTML = '✅ Enviado';
        btnEl.style.background = '#16a34a';
        btnEl.style.color = '#ffffff';
        setTimeout(() => {
            btnEl.innerHTML = prev;
            btnEl.style.background = '#0b111d';
            btnEl.style.color = '#ccff00';
        }, 1600);
    }
};

window.toggleTvMomentForm = function (show, reset = true) {
    const form = document.getElementById('tvshow-moment-form');
    if (!form) return;
    const shouldShow = typeof show === 'boolean' ? show : form.style.display === 'none';
    form.style.display = shouldShow ? 'flex' : 'none';
    if (shouldShow && reset) {
        document.getElementById('tvm-id').value = '';
        document.getElementById('tvm-kicker').value = '📢 AVISO ORGANIZACIÓN';
        document.getElementById('tvm-title').value = '';
        document.getElementById('tvm-sub').value = '';
        document.getElementById('tvm-speak').value = '';
        document.getElementById('tvm-horn').checked = false;
        document.getElementById('tvm-hot').checked = false;
        document.getElementById('tvm-confetti').checked = false;
        document.getElementById('tvm-voice').checked = true;
        const submitBtn = document.getElementById('tvm-save-btn');
        if (submitBtn) submitBtn.textContent = '💾 Guardar Momento';
    }
};

window.editTvShowMoment = function (id) {
    const m = getTvShowMoments().find(x => x.id === id);
    if (!m) return;
    toggleTvMomentForm(true, false);
    document.getElementById('tvm-id').value = m.id;
    document.getElementById('tvm-kicker').value = m.kicker || '';
    document.getElementById('tvm-title').value = m.title || '';
    document.getElementById('tvm-sub').value = m.sub || '';
    document.getElementById('tvm-speak').value = m.speakText || '';
    document.getElementById('tvm-horn').checked = !!m.horn;
    document.getElementById('tvm-hot').checked = !!m.hot;
    document.getElementById('tvm-confetti').checked = !!m.confetti;
    document.getElementById('tvm-voice').checked = m.voice !== false;
    const submitBtn = document.getElementById('tvm-save-btn');
    if (submitBtn) submitBtn.textContent = '💾 Actualizar Momento';
    document.getElementById('tvm-title')?.focus();
};

window.saveTvShowMomentFromForm = function () {
    const title = (document.getElementById('tvm-title')?.value || '').trim();
    if (!title) {
        if (typeof showToast === 'function') showToast('Escribe el mensaje principal del momento', 'error');
        return;
    }
    const id = (document.getElementById('tvm-id')?.value || '').trim();
    const item = {
        id: id || ('moment-' + Date.now()),
        kicker: (document.getElementById('tvm-kicker')?.value || '').trim() || '📢 AVISO ORGANIZACIÓN',
        title,
        sub: (document.getElementById('tvm-sub')?.value || '').trim(),
        speakText: (document.getElementById('tvm-speak')?.value || '').trim(),
        horn: !!document.getElementById('tvm-horn')?.checked,
        hot: !!document.getElementById('tvm-hot')?.checked,
        confetti: !!document.getElementById('tvm-confetti')?.checked,
        voice: !!document.getElementById('tvm-voice')?.checked,
        duration: 8500
    };
    const list = getTvShowMoments();
    const idx = list.findIndex(x => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    saveTvShowMoments(list);
    toggleTvMomentForm(false);
    renderTvShowMomentsList();
    renderTvRafflePrizesList();
    if (typeof showToast === 'function') showToast(idx >= 0 ? 'Momento actualizado' : 'Momento guardado en tu botonera', 'success');
};

window.deleteTvShowMoment = function (id) {
    const list = getTvShowMoments().filter(x => x.id !== id);
    saveTvShowMoments(list);
    renderTvShowMomentsList();
    renderTvRafflePrizesList();
    if (typeof showToast === 'function') showToast('Momento eliminado', 'info');
};

window.resetDefaultTvShowMoments = function () {
    saveTvShowMoments(DEFAULT_TV_SHOW_MOMENTS.map(m => ({ ...m })));
    renderTvShowMomentsList();
    renderTvRafflePrizesList();
    if (typeof showToast === 'function') showToast('Momentos predeterminados restaurados', 'success');
};

function renderAdminTvControlView() {
    const container = document.getElementById('admin-tv-view');
    if (!container) return;
    const cfg = getTvDirectorConfig();
    const isManual = !cfg.autoDirector && !cfg.hypeEnabled;
    const doneMap = getTvRundownDone();
    const doneCount = TV_DIRECTOR_RUNDOWN.filter(x => doneMap[x.id]).length;

    const rundownHtml = TV_DIRECTOR_RUNDOWN.map(item => {
        const isDone = !!doneMap[item.id];
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.5rem 0.7rem;border-radius:10px;border:1px solid ${isDone ? '#bbf7d0' : '#e2e8f0'};background:${isDone ? '#f0fdf4' : '#f8fafc'};">
                <div style="display:flex;align-items:center;gap:0.55rem;min-width:0;">
                    <span style="font-size:0.7rem;font-weight:900;padding:0.18rem 0.45rem;border-radius:6px;background:${isDone ? '#16a34a' : '#0b111d'};color:${isDone ? '#fff' : '#ccff00'};white-space:nowrap;">${item.time}</span>
                    <span style="font-size:0.79rem;font-weight:800;color:${isDone ? '#166534' : '#0b111d'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${isDone ? '✅ ' : ''}${safeHtml(item.title)}</span>
                </div>
                <button type="button" onclick="runTvRundownItem('${item.id}')" style="padding:0.35rem 0.65rem;border-radius:8px;border:none;background:${isDone ? '#e2e8f0' : '#0b111d'};color:${isDone ? '#334155' : '#ccff00'};font-weight:900;font-size:0.72rem;cursor:pointer;white-space:nowrap;">▶ Lanzar</button>
            </div>
        `;
    }).join('');

    const matchesAll = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) ? tournamentData.matches : [];
    const parseMatchTimeMins = (t) => {
        const mt = String(t || '').trim().match(/^(\d{1,2}):(\d{2})$/);
        return mt ? (parseInt(mt[1], 10) * 60 + parseInt(mt[2], 10)) : 999999;
    };
    const courtButtonsHtml = Array.from({ length: 14 }, (_, i) => i + 1).map(n => {
        const cm = matchesAll.filter(m => {
            const mt = String(m.court || '').match(/\d+/);
            return mt && parseInt(mt[0], 10) === n;
        }).sort((a, b) => parseMatchTimeMins(a.time) - parseMatchTimeMins(b.time));
        const nextM = cm.find(m => m.status === 'live') || cm.find(m => m.status !== 'finished');
        const subTag = nextM ? (nextM.time || 'Activo') : 'Fin';
        const isDone = !nextM;
        return `<button type="button" onclick="callSpecificCourtToTv(${n})" style="padding:0.42rem 0.2rem;border-radius:8px;border:1px solid ${isDone ? '#e2e8f0' : '#cbd5e1'};background:${isDone ? '#f1f5f9' : '#f8fafc'};color:${isDone ? '#94a3b8' : '#0b111d'};font-weight:900;font-size:0.74rem;cursor:pointer;display:flex;flex-direction:column;align-items:center;line-height:1.15;" title="${nextM ? `${nextM.teamA} vs ${nextM.teamB} (${nextM.time || ''})` : `Pista ${n} completada`}">
            <span>P${n}</span>
            <span style="font-size:0.6rem;font-weight:700;color:${isDone ? '#94a3b8' : '#16a34a'};">${safeHtml(subTag)}</span>
        </button>`;
    }).join('');

    // Radar Inteligente de Turnos en Vivo (se actualiza solo al meter resultados y clasificados)
    const timeGroups = {};
    matchesAll.forEach(m => {
        const t = String(m.time || '').trim();
        if (!t || t === 'TBD') return;
        if (!timeGroups[t]) timeGroups[t] = { time: t, total: 0, pending: 0, finished: 0, readyNames: 0, hasPlayoff: false };
        timeGroups[t].total++;
        if (m.status === 'finished') timeGroups[t].finished++;
        else timeGroups[t].pending++;
        if (m.stage && m.stage !== 'group') timeGroups[t].hasPlayoff = true;
        const aOk = m.teamA && !/^(TBD|Ganador|Perdedor|1º|2º|3º|4º|Falta)/i.test(String(m.teamA).trim());
        const bOk = m.teamB && !/^(TBD|Ganador|Perdedor|1º|2º|3º|4º|Falta)/i.test(String(m.teamB).trim());
        if (aOk && bOk) timeGroups[t].readyNames++;
    });
    const sortedSlots = Object.values(timeGroups).sort((a, b) => a.time.localeCompare(b.time));
    const nextActiveSlot = sortedSlots.find(s => s.pending > 0)?.time || '';
    const smartSlotsHtml = sortedSlots.length ? sortedSlots.map(s => {
        const isNext = s.time === nextActiveSlot;
        const isDone = s.pending === 0;
        const safeT = safeHtml(s.time).replace(/'/g, "\\'");
        return `
            <button type="button" onclick="triggerSmartTimeSlotCall('${safeT}')" ${isDone ? 'disabled' : ''} style="padding:0.55rem 0.65rem;border-radius:10px;border:1px solid ${isNext ? '#ccff00' : (s.hasPlayoff ? 'rgba(56,189,248,0.45)' : 'rgba(255,255,255,0.18)')};background:${isNext ? 'rgba(204,255,0,0.18)' : (isDone ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)')};color:${isDone ? '#64748b' : '#fff'};font-weight:800;font-size:0.76rem;cursor:${isDone ? 'default' : 'pointer'};text-align:left;opacity:${isDone ? '0.6' : '1'};">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.3rem;">
                    <span style="color:${isNext ? '#ccff00' : (s.hasPlayoff ? '#38bdf8' : '#e2e8f0')};font-size:0.82rem;font-weight:900;">${safeHtml(s.time)}</span>
                    <span style="font-size:0.64rem;padding:1px 5px;border-radius:5px;background:${isNext ? '#ccff00' : (isDone ? '#1e293b' : 'rgba(255,255,255,0.14)')};color:${isNext ? '#0b111d' : '#cbd5e1'};font-weight:900;">${isNext ? 'SIGUIENTE' : (isDone ? '✓ FIN' : `${s.pending} pend.`)}</span>
                </div>
                <div style="font-size:0.68rem;color:#94a3b8;margin-top:2px;">${s.hasPlayoff ? '🏆 Eliminatoria / Final' : '🎾 Grupos'} · ${s.readyNames}/${s.total} listas</div>
            </button>
        `;
    }).join('') : `<div style="color:#94a3b8;font-size:0.78rem;">No hay turnos con hora cargados todavía.</div>`;

    container.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:1rem;">
            <!-- Cabecera Control TV -->
            <div style="background:#0b111d;color:#fff;border-radius:16px;padding:1rem 1.25rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
                <div>
                    <div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
                        <h2 style="margin:0;font-size:1.15rem;font-weight:900;color:#fff;"><i class="fas fa-tv" style="color:#ccff00;"></i> Control TV · Mesa de Realización PRO</h2>
                        <button type="button" onclick="saveTvDirectorConfig({autoDirector:false,hypeEnabled:false}); renderAdminTvControlView();" title="Pulsa para asegurar Modo 100% Manual" style="border:none;cursor:pointer;padding:0.22rem 0.65rem;border-radius:999px;font-size:0.7rem;font-weight:900;letter-spacing:0.04em;background:${isManual ? '#ccff00' : '#f97316'};color:#0b111d;">
                            ${isManual ? '🎛️ MODO MANUAL (TÚ DECIDES)' : '🤖 AUTOMÁTICO ACTIVO · Clic para pasar a Manual'}
                        </button>
                    </div>
                    <div style="font-size:0.78rem;color:#94a3b8;margin-top:0.25rem;">Escaleta oficial, llamadas por pista (1–14), bocina, megafonía IA HD y botonera de momentos.</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                    <button type="button" onclick="dispatchTvShowEvent({kicker:'🚨 FIN DE TIEMPO',title:'¡FIN DEL PARTIDO!',sub:'Terminad el punto en juego y apuntad el resultado en la hoja de la pista o comunicadlo al staff',speakText:'Fin del partido. Por favor, terminad el punto en juego y apuntad el resultado en la hoja impresa de la pista o comunicadlo al staff.',horn:true,hot:true,duration:9000})" style="padding:0.55rem 0.9rem;border-radius:10px;border:none;background:#dc2626;color:#fff;font-weight:900;font-size:0.78rem;cursor:pointer;">
                        🎺 Bocina Fin Partido
                    </button>
                    <button type="button" onclick="stopTvVoiceNow()" style="padding:0.55rem 0.9rem;border-radius:10px;border:1px solid rgba(251,191,36,0.55);background:rgba(245,158,11,0.2);color:#fde68a;font-weight:900;font-size:0.78rem;cursor:pointer;">
                        🔇 Parar Voz
                    </button>
                    <button type="button" onclick="clearTvShowBanner()" style="padding:0.55rem 0.9rem;border-radius:10px;border:1px solid rgba(248,113,113,0.5);background:rgba(239,68,68,0.18);color:#fecaca;font-weight:900;font-size:0.78rem;cursor:pointer;">
                        <i class="fas fa-eye-slash"></i> Limpiar TV
                    </button>
                    <a href="tv.html" target="_blank" style="padding:0.55rem 0.9rem;border-radius:10px;border:none;background:#ccff00;color:#0b111d;font-weight:900;font-size:0.78rem;text-decoration:none;display:inline-flex;align-items:center;gap:0.4rem;">
                        <i class="fas fa-external-link-alt"></i> Abrir TV
                    </a>
                </div>
            </div>

            <!-- ESCALETA PROFESIONAL DE REALIZACIÓN DEL TORNEO -->
            <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.7rem;box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
                    <div>
                        <div style="font-size:0.9rem;font-weight:900;color:#0b111d;">🎬 Escaleta Oficial de Realización (${doneCount}/${TV_DIRECTOR_RUNDOWN.length} lanzados)</div>
                        <div style="font-size:0.73rem;color:#64748b;font-weight:600;">Guion profesional paso a paso del torneo · Lanza cada momento a su hora con 1 clic</div>
                    </div>
                    <button type="button" onclick="resetTvRundownDone()" style="padding:0.35rem 0.65rem;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;font-weight:800;font-size:0.72rem;cursor:pointer;">↺ Reiniciar Escaleta</button>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:0.45rem;">
                    ${rundownHtml}
                </div>
            </div>

            <!-- Grid Principal en 2 Columnas -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:1rem;align-items:start;">
                <!-- COLUMNA IZQUIERDA: Lanzamiento Manual Directo -->
                <div style="display:flex;flex-direction:column;gap:1rem;">
                    <!-- 1. Aviso Puntual Rápido -->
                    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.65rem;box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                        <div style="font-size:0.86rem;font-weight:900;color:#0b111d;">📢 Lanzar Mensaje Manual a la TV</div>
                        <input id="tvshow-custom-msg" type="text" placeholder="Escribe el aviso... Ej: ¡Turno de las 17:00 a pista ya!" style="width:100%;box-sizing:border-box;padding:0.7rem 0.85rem;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;font-size:0.88rem;font-weight:700;">
                        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
                            <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;font-size:0.78rem;font-weight:800;color:#334155;">
                                <label style="display:flex;align-items:center;gap:0.3rem;cursor:pointer;"><input type="checkbox" id="tvshow-custom-horn"> 🎺 Bocina</label>
                                <label style="display:flex;align-items:center;gap:0.3rem;cursor:pointer;"><input type="checkbox" id="tvshow-custom-voice" checked> 🎙️ Voz</label>
                                <label style="display:flex;align-items:center;gap:0.3rem;cursor:pointer;"><input type="checkbox" id="tvshow-custom-confetti"> 🎉 Confeti</label>
                            </div>
                            <button type="button" onclick="const v=document.getElementById('tvshow-custom-msg').value.trim(); const h=!!document.getElementById('tvshow-custom-horn')?.checked; const vc=!!document.getElementById('tvshow-custom-voice')?.checked; const cf=!!document.getElementById('tvshow-custom-confetti')?.checked; if(v){dispatchTvShowEvent({kicker:'📢 AVISO ORGANIZACIÓN',title:v,sub:'5º Open SomosPádel Barcelona',horn:h,hot:h,confetti:cf,speakText:vc?('Atención jugadores. '+v):'',duration:9000}); document.getElementById('tvshow-custom-msg').value='';}" style="padding:0.6rem 1.15rem;border-radius:10px;border:none;background:#0b111d;color:#ccff00;font-weight:900;font-size:0.82rem;cursor:pointer;">▶ Enviar a TV</button>
                        </div>
                    </div>

                    <!-- 2. Llamada Directa a una Pista (P1–P14) -->
                    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.55rem;">
                        <div style="font-size:0.84rem;font-weight:900;color:#0b111d;">🎾 Llamada Rápida por Pista Individual (1–14)</div>
                        <div style="font-size:0.72rem;color:#64748b;font-weight:600;">Pulsa una pista para llamar por megafonía a las parejas de ese partido</div>
                        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0.35rem;">
                            ${courtButtonsHtml}
                        </div>
                    </div>

                    <!-- 3. Radar Inteligente de Turnos en Vivo (se actualiza solo al meter resultados) -->
                    <div style="background:#0f172a;border:1px solid #334155;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.65rem;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                            <div>
                                <div style="font-size:0.74rem;font-weight:900;letter-spacing:0.06em;color:#ccff00;">🧠 RADAR INTELIGENTE DE TURNOS (ACTUALIZACIÓN EN VIVO)</div>
                                <div style="font-size:0.69rem;color:#94a3b8;margin-top:2px;">Detecta automáticamente cada turno y los nuevos clasificados en eliminatorias/finales</div>
                            </div>
                            <button type="button" onclick="triggerRealTvHighlight('next')" style="padding:0.35rem 0.65rem;border-radius:8px;border:1px solid rgba(204,255,0,0.45);background:rgba(204,255,0,0.16);color:#ccff00;font-weight:900;font-size:0.72rem;cursor:pointer;">⚡ Llamar Siguiente</button>
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:0.45rem;">
                            ${smartSlotsHtml}
                        </div>
                    </div>

                    <!-- 4. Show Especial: Gestor de Premios + Ruleta en Vivo + Foto Campeones -->
                    <div class="raffle-panel">
                        <div class="raffle-header-top">
                            <div>
                                <div class="raffle-title">🎰 RULETA Y GESTOR DE PREMIOS DEL SORTEO</div>
                                <div id="tv-raffle-players-count" class="raffle-stats-bar">Cargando bombo de jugadores...</div>
                            </div>
                        </div>
                        <div class="raffle-actions-grid">
                            <button type="button" class="raffle-action-btn" onclick="shareTvRafflePrizesWhatsApp()" title="Compartir la lista completa de premios por WhatsApp" style="border:1px solid rgba(37,211,102,0.6);background:rgba(37,211,102,0.18);color:#4ade80;">📲 Lista Premios WA</button>
                            <button type="button" class="raffle-action-btn" onclick="shareTvRaffleWinnersWhatsApp()" title="Enviar por WhatsApp al grupo todos los ganadores del sorteo" style="border:1px solid rgba(34,197,94,0.85);background:rgba(22,163,74,0.32);color:#bbf7d0;">🏆 Enviar Ganadores WA</button>
                            <button type="button" class="raffle-action-btn" onclick="loadOfficialTvRafflePrizes()" title="Cargar la lista oficial real de ${DEFAULT_TV_RAFFLE_PRIZES.length} premios" style="border:1px solid rgba(250,204,21,0.55);background:rgba(250,204,21,0.16);color:#fde047;">📋 Cargar Sorteo (${DEFAULT_TV_RAFFLE_PRIZES.length})</button>
                            <button type="button" class="raffle-action-btn" onclick="replayLastTvRaffle(false)" title="Volver a lanzar la animación del último sorteo" style="border:1px solid rgba(204,255,0,0.45);background:rgba(204,255,0,0.14);color:#ccff00;">🔁 Repetir Animación</button>
                            <button type="button" class="raffle-action-btn" onclick="replayLastTvRaffle(true)" title="Grabar y descargar vídeo de la ruleta en la TV" style="border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.15);color:#7dd3fc;">📥 Descargar Vídeo</button>
                            <button type="button" class="raffle-action-btn" onclick="resetTvRaffleWinners()" style="border:1px solid #475569;background:#1e293b;color:#cbd5e1;">↺ Reiniciar Bombo</button>
                        </div>
                        <div class="raffle-add-row">
                            <input id="tv-raffle-prize" type="text" placeholder="Nuevo premio (Ej: Pala Oficial / Paletero / Cena)" onkeydown="if(event.key==='Enter') addTvRafflePrize()">
                            <button type="button" onclick="addTvRafflePrize()">+ Añadir Premio</button>
                        </div>
                        <div id="tv-raffle-prizes-list" class="raffle-prizes-list"></div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:0.5rem;padding-top:0.5rem;border-top:1px solid rgba(255,255,255,0.1);">
                            <button type="button" onclick="launchTvChampionsPhotoBoard()" style="padding:0.68rem;border-radius:10px;border:1px solid rgba(251,191,36,0.55);background:rgba(251,191,36,0.16);color:#fde68a;font-weight:900;font-size:0.82rem;cursor:pointer;">🏆 Foto Campeones</button>
                            <button type="button" onclick="triggerRealTvHighlight('mvp')" style="padding:0.68rem;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;font-weight:800;font-size:0.82rem;cursor:pointer;">🔥 MVP / On Fire</button>
                            <button type="button" onclick="triggerRealTvHighlight('match')" style="padding:0.68rem;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;font-weight:800;font-size:0.82rem;cursor:pointer;">⚡ Partidazo</button>
                        </div>
                    </div>
                </div>

                <!-- COLUMNA DERECHA: Botonera de Momentos del Torneo -->
                <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.75rem;box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                        <div>
                            <div style="font-size:0.88rem;font-weight:900;color:#0b111d;">🎬 Botonera PRO de Momentos del Torneo</div>
                            <div style="font-size:0.73rem;color:#64748b;font-weight:600;">12 mensajes profesionales listos para lanzar con 1 clic (editables y sincronizados)</div>
                        </div>
                        <div style="display:flex;gap:0.4rem;">
                            <button type="button" onclick="resetDefaultTvShowMoments()" title="Cargar los 12 mensajes PRO predeterminados" style="padding:0.42rem 0.65rem;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;font-weight:800;font-size:0.74rem;cursor:pointer;">↺ Cargar Pack PRO (12)</button>
                            <button type="button" onclick="toggleTvMomentForm(true, true)" style="padding:0.42rem 0.8rem;border-radius:9px;border:none;background:#0b111d;color:#ccff00;font-weight:900;font-size:0.76rem;cursor:pointer;">+ Nuevo</button>
                        </div>
                    </div>

                    <div id="tvshow-moment-form" style="display:none;flex-direction:column;gap:0.55rem;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:0.8rem;">
                        <input type="hidden" id="tvm-id">
                        <div style="display:grid;grid-template-columns:1fr 2fr;gap:0.5rem;">
                            <input id="tvm-kicker" type="text" placeholder="Etiqueta (Ej: 🚨 FIN DE TIEMPO)" style="padding:0.5rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;font-weight:700;">
                            <input id="tvm-title" type="text" placeholder="Mensaje gigante en TV (Ej: FIN DEL PARTIDO)" style="padding:0.5rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.8rem;font-family:inherit;font-weight:800;">
                        </div>
                        <input id="tvm-sub" type="text" placeholder="Subtítulo opcional en pantalla (Ej: Venid a la mesa de organización)" style="padding:0.5rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;">
                        <input id="tvm-speak" type="text" placeholder="Texto para megafonía (opcional; si lo dejas vacío lee el mensaje gigante)" style="padding:0.5rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;">
                        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;font-size:0.78rem;font-weight:800;color:#1e293b;">
                            <label style="display:flex;align-items:center;gap:0.35rem;cursor:pointer;"><input type="checkbox" id="tvm-horn"> 🎺 Sonar Bocina</label>
                            <label style="display:flex;align-items:center;gap:0.35rem;cursor:pointer;"><input type="checkbox" id="tvm-hot"> 🔥 Alerta Urgente</label>
                            <label style="display:flex;align-items:center;gap:0.35rem;cursor:pointer;"><input type="checkbox" id="tvm-confetti"> 🎉 Confeti</label>
                            <label style="display:flex;align-items:center;gap:0.35rem;cursor:pointer;"><input type="checkbox" id="tvm-voice" checked> 🎙️ Leer por Voz</label>
                        </div>
                        <div style="display:flex;justify-content:flex-end;gap:0.45rem;margin-top:0.2rem;">
                            <button type="button" onclick="toggleTvMomentForm(false)" style="padding:0.45rem 0.85rem;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:800;font-size:0.76rem;cursor:pointer;">Cancelar</button>
                            <button type="button" id="tvm-save-btn" onclick="saveTvShowMomentFromForm()" style="padding:0.45rem 0.95rem;border-radius:8px;border:none;background:#0b111d;color:#ccff00;font-weight:900;font-size:0.76rem;cursor:pointer;">💾 Guardar Momento</button>
                        </div>
                    </div>

                    <div id="tvshow-moments-grid" style="display:flex;flex-direction:column;gap:0.5rem;max-height:560px;overflow-y:auto;padding-right:0.2rem;"></div>
                </div>
            </div>

            <!-- BLOQUE INFERIOR: Ajustes de Efectos, Voz y Automatización (Apagada por defecto) -->
            <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:1rem;display:flex;flex-direction:column;gap:0.85rem;">
                <div style="font-size:0.84rem;font-weight:900;color:#0b111d;">⚙️ Ajustes de Pantalla TV, Efectos y Megafonía</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.5rem;">
                    <label style="display:flex;align-items:center;gap:0.5rem;padding:0.6rem 0.75rem;border:1px solid #e2e8f0;border-radius:12px;font-size:0.8rem;font-weight:800;cursor:pointer;background:#f8fafc;">
                        <input type="checkbox" ${cfg.voiceEnabled !== false ? 'checked' : ''} onchange="saveTvDirectorConfig({voiceEnabled:this.checked})"> 🔊 Megafonía con Voz (Speaker)
                    </label>
                    <label style="display:flex;align-items:center;gap:0.5rem;padding:0.6rem 0.75rem;border:1px solid #e2e8f0;border-radius:12px;font-size:0.8rem;font-weight:800;cursor:pointer;background:#f8fafc;">
                        <input type="checkbox" ${cfg.confettiEnabled ? 'checked' : ''} onchange="saveTvDirectorConfig({confettiEnabled:this.checked})"> 🎉 Confeti en Celebraciones
                    </label>
                    <label style="display:flex;align-items:center;gap:0.5rem;padding:0.6rem 0.75rem;border:1px solid #e2e8f0;border-radius:12px;font-size:0.8rem;font-weight:800;cursor:pointer;background:#f8fafc;">
                        <input type="checkbox" ${cfg.xmasEnabled ? 'checked' : ''} onchange="saveTvDirectorConfig({xmasEnabled:this.checked})"> 👑 Efecto Reyes Magos
                    </label>
                    <label style="display:flex;align-items:center;gap:0.5rem;padding:0.6rem 0.75rem;border:1px dashed #cbd5e1;border-radius:12px;font-size:0.78rem;font-weight:800;cursor:pointer;color:#475569;">
                        <input type="checkbox" ${cfg.autoDirector ? 'checked' : ''} onchange="saveTvDirectorConfig({autoDirector:this.checked}); renderAdminTvControlView();"> 🤖 Director Autónomo (opcional)
                    </label>
                    <label style="display:flex;align-items:center;gap:0.5rem;padding:0.6rem 0.75rem;border:1px dashed #cbd5e1;border-radius:12px;font-size:0.78rem;font-weight:800;cursor:pointer;color:#475569;">
                        <input type="checkbox" ${cfg.hypeEnabled ? 'checked' : ''} onchange="saveTvDirectorConfig({hypeEnabled:this.checked}); renderAdminTvControlView();"> 🔥 Flashes Automáticos (opcional)
                    </label>
                </div>

                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:0.85rem;display:flex;flex-direction:column;gap:0.65rem;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                        <div>
                            <span style="font-size:0.8rem;font-weight:900;color:#0b111d;">🎙️ Motor de Voz y Megafonía</span>
                            <div style="font-size:0.72rem;color:#64748b;font-weight:600;">Recomendado: abre la TV en <strong>Microsoft Edge</strong> para usar las voces neuronales gratuitas Álvaro y Elvira sin límite.</div>
                        </div>
                        <button type="button" onclick="dispatchTvShowEvent({kicker:'🎙️ PRUEBA DE MEGAFONÍA',title:'¡ATENCIÓN EN EL CLUB!',sub:'Probando voz oficial · 5º Open SomosPádel BCN',speakText:'¡Atención en todo el club! ¡Qué partidazo se viene en pista central! Bienvenidos al Quinto Open Somos Pádel Barcelona.',duration:6500})" style="padding:0.42rem 0.85rem;border-radius:8px;border:none;background:#0b111d;color:#ccff00;font-size:0.76rem;font-weight:900;cursor:pointer;">🎙️ Probar Voz</button>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.5rem;">
                        <select onchange="saveTvDirectorConfig({voiceEngine:this.value}); renderAdminTvControlView();" style="padding:0.52rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;font-weight:800;background:#fff;">
                            <option value="edge" ${(!cfg.voiceEngine || cfg.voiceEngine === 'edge' || cfg.voiceEngine === 'free') ? 'selected' : ''}>🌊 Voz Natural Humana Gratis (Microsoft Edge)</option>
                            <option value="piper" ${cfg.voiceEngine === 'piper' ? 'selected' : ''}>💻 Voz IA Offline Local (Piper)</option>
                            <option value="elevenlabs" ${cfg.voiceEngine === 'elevenlabs' ? 'selected' : ''}>✨ ElevenLabs (requiere créditos)</option>
                        </select>
                        <select onchange="saveTvDirectorConfig({freeVoicePref:this.value})" style="padding:0.52rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;font-weight:800;background:#fff;${cfg.voiceEngine === 'elevenlabs' ? 'display:none;' : ''}">
                            <option value="alvaro" ${(!cfg.freeVoicePref || cfg.freeVoicePref === 'alvaro') ? 'selected' : ''}>🇪🇸 Álvaro Online Natural (Hombre)</option>
                            <option value="elvira" ${cfg.freeVoicePref === 'elvira' ? 'selected' : ''}>🇪🇸 Elvira Online Natural (Mujer)</option>
                            <option value="alternate" ${cfg.freeVoicePref === 'alternate' ? 'selected' : ''}>🎙️ Alternar Álvaro y Elvira</option>
                        </select>
                        <select onchange="saveTvDirectorConfig({voiceRate:parseFloat(this.value)})" style="padding:0.52rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;font-family:inherit;font-weight:800;background:#fff;${cfg.voiceEngine === 'elevenlabs' ? 'display:none;' : ''}">
                            <option value="0.90" ${Number(cfg.voiceRate) === 0.90 ? 'selected' : ''}>🐢 Pausada / Club con eco (0.90x)</option>
                            <option value="0.96" ${!cfg.voiceRate || Number(cfg.voiceRate) === 0.96 || Number(cfg.voiceRate) === 0.98 ? 'selected' : ''}>🎯 Natural locutor profesional (0.96x)</option>
                            <option value="1.03" ${Number(cfg.voiceRate) === 1.03 || Number(cfg.voiceRate) === 1.05 ? 'selected' : ''}>⚡ Dinámica (1.03x)</option>
                        </select>
                    </div>
                    ${cfg.voiceEngine === 'elevenlabs' ? `
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0.45rem;">
                        <input type="password" value="${safeHtml(cfg.elevenApiKey || '')}" placeholder="API Key ElevenLabs (xi-...)" onchange="saveTvDirectorConfig({elevenApiKey:this.value.trim()})" style="padding:0.48rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.76rem;font-family:inherit;">
                        <input type="text" value="${safeHtml(cfg.elevenVoiceId || 'w2aoLOMSUpDt3YQislu1,pVQ0CfaMVwhUv6LkPMew')}" placeholder="Voice IDs separados por coma (alternan)" onchange="saveTvDirectorConfig({elevenVoiceId:this.value.trim()})" style="padding:0.48rem 0.65rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.76rem;font-family:inherit;">
                    </div>` : ''}
                </div>
            </div>
        </div>
    `;
    renderTvShowMomentsList();
    renderTvRafflePrizesList();

    // Sincronizar momentos y config desde Firebase si hay cambios desde otro dispositivo
    try {
        const db = window.db || (window.firebase && firebase.database ? firebase.database() : null);
        if (db && !window._tvAdminSyncBound) {
            window._tvAdminSyncBound = true;
            const root = typeof FIREBASE_EVENT_ROOT !== 'undefined' ? FIREBASE_EVENT_ROOT : 'presence/online/__evento_navidad_2026';
            db.ref(`${root}/tvShowMoments`).on('value', snap => {
                const v = snap.val();
                if (Array.isArray(v)) {
                    localStorage.setItem('somospadel_tv_moments', JSON.stringify(v));
                    if (adminViewMode === 'tv') renderTvShowMomentsList();
                }
            });
            db.ref(`${root}/tvShowConfig`).on('value', snap => {
                const v = snap.val();
                if (v && typeof v === 'object') {
                    localStorage.setItem('somospadel_tv_director_cfg', JSON.stringify(v));
                }
            });
        }
    } catch (_) {}
}
window.renderAdminTvControlView = renderAdminTvControlView;

function openAdminTvShowModal() {
    if (typeof setAdminViewMode === 'function') {
        setAdminViewMode('tv');
        return;
    }
}
window.openAdminTvShowModal = openAdminTvShowModal;

function renderAdminCollaboratorsView() {
    const container = document.getElementById('admin-collaborators-view');
    if (!container) return;

    const list = getCollaboratorsList(false);
    const activeList = list.filter(c => c.active);
    const activeCount = activeList.length;
    const withUrlCount = activeList.filter(c => (c.url || '').trim().length > 0).length;
    const goldCount = activeList.filter(c => c.tier === 'oro').length;

    container.innerHTML = `
        <div class="colab-header-card colab-pro-header">
            <div>
                <h2><i class="fas fa-handshake" style="color:#0b111d;"></i> COLABORADORES Y PATROCINADORES</h2>
                <p>Gestiona tus marcas por nivel (Oro, Plata, Colaborador), previsualiza el ticker en directo y genera el Muro de Patrocinadores para redes y TV.</p>
            </div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                <button type="button" class="hdr-btn colab-btn-volt" onclick="downloadSponsorsPhotocallImage()">
                    <i class="fas fa-camera-retro"></i> Muro Sponsors (PNG)
                </button>
                <button type="button" class="hdr-btn colab-btn-dark" onclick="downloadQrPosterImage()">
                    <i class="fas fa-qrcode"></i> Cartel QR Pistas
                </button>
                <button type="button" class="hdr-btn colab-btn-dark" onclick="copySponsorsReportWhatsApp()">
                    <i class="fab fa-whatsapp"></i> Informe Sponsors
                </button>
                <button type="button" class="hdr-btn" onclick="toggleCollaboratorPreviewBg()">
                    <i class="fas fa-${colabPreviewDarkBg ? 'sun' : 'moon'}"></i> Fondo ${colabPreviewDarkBg ? 'Claro' : 'Oscuro'}
                </button>
                <button type="button" class="hdr-btn" onclick="resetDefaultCollaborators()">
                    <i class="fas fa-undo"></i> Restaurar
                </button>
            </div>
        </div>

        <div class="colab-roi-strip">
            <div class="colab-roi-item"><strong>${activeCount} / ${list.length}</strong><span>Logos visibles</span></div>
            <div class="colab-roi-item"><strong>${goldCount}</strong><span>Patrocinadores Oro</span></div>
            <div class="colab-roi-item"><strong>${withUrlCount}</strong><span>Con enlace web/IG</span></div>
            <div class="colab-roi-item"><strong>4 canales</strong><span>App · Ticker · Story · TV</span></div>
        </div>

        ${activeList.length > 0 ? `
            <div class="colab-live-ticker-preview">
                <div class="colab-live-ticker-label"><i class="fas fa-tv"></i> VISTA PREVIA EN DIRECTO (APP &amp; MODO TV)</div>
                <div class="colab-live-ticker-track">
                    ${activeList.map(c => `
                        <div class="colab-ticker-chip ${c.tier === 'oro' ? 'is-gold' : ''}">
                            <img src="${safeHtml(c.logo)}" alt="${safeHtml(c.name)}" onerror="this.style.display='none'">
                            <span>${safeHtml(c.name)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}

        <div class="colab-upload-panel colab-pro-dropzone" id="colab-dropzone"
             onclick="document.getElementById('colab-file-input').click()"
             ondragover="event.preventDefault(); this.classList.add('drag-over');"
             ondragleave="this.classList.remove('drag-over');"
             ondrop="event.preventDefault(); this.classList.remove('drag-over'); handleCollaboratorFilesUpload(event.dataTransfer.files);">
            <i class="fas fa-cloud-upload-alt"></i>
            <h3>Arrastra aquí tus logos o haz clic para subir</h3>
            <p>Puedes seleccionar varios archivos a la vez (PNG con fondo transparente, JPG, WebP o SVG). Se optimizan automáticamente.</p>
            <span class="hdr-btn colab-btn-volt" style="pointer-events:none;">
                <i class="fas fa-plus"></i> Seleccionar Logos
            </span>
            <input type="file" id="colab-file-input" accept="image/*" multiple style="display:none;"
                   onchange="if(this.files && this.files.length) { handleCollaboratorFilesUpload(this.files); this.value=''; }">
        </div>

        <div class="colab-url-bar">
            <div class="colab-field">
                <label for="colab-new-name">Nombre del colaborador</label>
                <input type="text" id="colab-new-name" placeholder="Ej: Estrella Damm">
            </div>
            <div class="colab-field">
                <label for="colab-new-logo-url">URL o archivo del logo</label>
                <input type="text" id="colab-new-logo-url" placeholder="https://... o sponsor_nuevo.png">
            </div>
            <div class="colab-field">
                <label for="colab-new-web-url">Web / Instagram (opcional)</label>
                <input type="text" id="colab-new-web-url" placeholder="https://instagram.com/...">
            </div>
            <button type="button" class="hdr-btn colab-btn-dark" onclick="addCollaboratorByUrl()" style="height:38px;">
                <i class="fas fa-link"></i> Añadir por URL
            </button>
        </div>

        ${list.length === 0 ? `
            <div style="text-align:center; padding:3rem 1rem; color:#6b7280; background:#f9fafb; border:1px solid #e5e7eb; border-radius:14px;">
                <i class="fas fa-images" style="font-size:2.2rem; margin-bottom:0.5rem; display:block; color:#9ca3af;"></i>
                No hay colaboradores añadidos todavía. Sube tus logos arriba para empezar.
            </div>
        ` : `
            <div class="colab-grid">
                ${list.map((c, idx) => `
                    <div class="colab-card ${c.active ? '' : 'is-hidden-colab'} ${c.tier === 'oro' ? 'is-gold-card' : ''}">
                        <div class="colab-logo-preview ${colabPreviewDarkBg ? 'dark-bg' : ''}">
                            <span class="colab-order-badge">#${idx + 1}</span>
                            <span class="colab-status-badge ${c.active ? 'active' : 'hidden-badge'}">${c.active ? 'Visible' : 'Oculto'}</span>
                            <img src="${safeHtml(c.logo)}" alt="${safeHtml(c.name)}" onerror="this.style.opacity='0.25'">
                        </div>
                        <div class="colab-card-body">
                            <select class="colab-tier-select" onchange="updateCollaboratorField('${c.id}', 'tier', this.value)" aria-label="Nivel de patrocinio">
                                <option value="oro" ${c.tier === 'oro' ? 'selected' : ''}>🥇 Patrocinador Oficial (Oro)</option>
                                <option value="plata" ${c.tier === 'plata' ? 'selected' : ''}>🥈 Partner (Plata)</option>
                                <option value="colaborador" ${(!c.tier || c.tier === 'colaborador') ? 'selected' : ''}>🤝 Colaborador</option>
                            </select>
                            <input type="text" value="${safeHtml(c.name)}" placeholder="Nombre del colaborador"
                                   onchange="updateCollaboratorField('${c.id}', 'name', this.value)">
                            <input type="text" class="colab-url-input" value="${safeHtml(c.url || '')}" placeholder="Web o Instagram (opcional)"
                                   onchange="updateCollaboratorField('${c.id}', 'url', this.value)">
                        </div>
                        <div class="colab-card-actions">
                            <div style="display:flex; gap:0.3rem;">
                                <button type="button" class="colab-icon-btn" title="Mover antes" ${idx === 0 ? 'disabled' : ''} onclick="moveCollaborator('${c.id}', -1)">
                                    <i class="fas fa-arrow-left"></i>
                                </button>
                                <button type="button" class="colab-icon-btn" title="Mover después" ${idx === list.length - 1 ? 'disabled' : ''} onclick="moveCollaborator('${c.id}', 1)">
                                    <i class="fas fa-arrow-right"></i>
                                </button>
                            </div>
                            <div style="display:flex; gap:0.3rem;">
                                <button type="button" class="colab-icon-btn" title="${c.active ? 'Ocultar' : 'Mostrar'}" onclick="toggleCollaboratorActive('${c.id}')">
                                    <i class="fas fa-${c.active ? 'eye-slash' : 'eye'}"></i> ${c.active ? 'Ocultar' : 'Mostrar'}
                                </button>
                                <button type="button" class="colab-icon-btn danger" title="Eliminar" onclick="deleteCollaborator('${c.id}')">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `}
    `;
}
window.renderAdminCollaboratorsView = renderAdminCollaboratorsView;

function getCategoryColorVar(cat) {
    const slug = typeof getCategoryClass === 'function' ? getCategoryClass(cat) : '';
    const map = {
        '4fem': 'var(--cat-4fem)',
        '4mix': 'var(--cat-4mix)',
        '4masc': 'var(--cat-4masc)',
        '3mix': 'var(--cat-3mix)',
        '3masc': 'var(--cat-3masc)'
    };
    return map[slug] || '#3b82f6';
}

function sortCourtsList(courtsArr) {
    return [...courtsArr].sort((a, b) => {
        const numA = parseInt(String(a).replace(/\D/g, '')) || 999;
        const numB = parseInt(String(b).replace(/\D/g, '')) || 999;
        return numA - numB;
    });
}

// Genera una etiqueta de PISTA con escala progresiva de colores: de más claro (Pista 1) a más oscuro (Pista 14)
function renderCourtPillHtml(courtText, extraLabel = '', small = false) {
    const raw = String(courtText || 'Pista ?').trim();
    const matchNum = raw.match(/\d+/);
    const num = matchNum ? Math.min(14, Math.max(1, parseInt(matchNum[0], 10))) : 0;
    const toneClass = num > 0 ? `court-tone-${num}` : 'court-tone-default';
    const sizeClass = small ? 'court-pop-sm' : '';
    const displayLabel = extraLabel ? `${extraLabel} ${raw.toUpperCase()}` : raw.toUpperCase();
    return `<span class="court-pop-pill ${toneClass} ${sizeClass}"><i class="fas fa-map-marker-alt"></i> ${safeHtml(displayLabel)}</span>`;
}
window.renderCourtPillHtml = renderCourtPillHtml;

function buildScheduleCardHtml(match, mode, favTeam) {
    const catClass = getCategoryClass(match.category);
    const isMyMatch = favTeam && (match.teamA === favTeam || match.teamB === favTeam);
    const isLive = match.status === 'live';
    const isFinished = match.status === 'finished';
    const isPlayoff = match.stage && match.stage !== 'group';
    const hasScore = isLive || isFinished;
    const scoreA = hasScore ? (match.scoreA ?? 0) : '–';
    const scoreB = hasScore ? (match.scoreB ?? 0) : '–';
    const winA = isFinished && (match.scoreA ?? 0) > (match.scoreB ?? 0);
    const winB = isFinished && (match.scoreB ?? 0) > (match.scoreA ?? 0);

    // Mostrar SIEMPRE la hora + la PISTA bien visible al lado de la categoría (de claro a oscuro según nº pista)
    const timeBadge = `<span class="sched-badge-main sched-badge-time"><i class="far fa-clock"></i> ${safeHtml(match.time || 'TBD')}</span>`;
    const courtBadge = renderCourtPillHtml(match.court || 'Pista ?');

    const groupText = match.group ? `G.${safeHtml(match.group)}` : safeHtml(match.matchName || '');
    const playoffBadge = isPlayoff
        ? `<span class="sched-playoff-badge"><i class="fas fa-trophy"></i> ${safeHtml(match.matchName || match.stage.toUpperCase())}</span>`
        : '';

    const statusBadge = isLive
        ? `<span class="sched-status-pill live"><span class="live-dot"></span> EN JUEGO</span>`
        : (isFinished
            ? `<span class="sched-status-pill finished"><i class="fas fa-check"></i> FIN</span>`
            : `<span class="sched-status-pill pending">PENDIENTE</span>`);

    const myBadge = isMyMatch ? `<span class="sched-my-badge"><i class="fas fa-star"></i> TU PARTIDO</span>` : '';

    return `
        <div class="sched-card sched-cat-${catClass} ${isLive ? 'is-live' : ''} ${isFinished ? 'is-finished' : ''} ${isMyMatch ? 'is-my-match' : ''} ${isPlayoff ? 'is-playoff' : ''}" data-match-id="${safeHtml(String(match.id))}">
            <div class="sched-card-top">
                <div class="sched-card-top-left">
                    ${timeBadge}
                    <span class="sched-cat-tag sched-cat-tag-${catClass}">${safeHtml(match.category)}${groupText && !isPlayoff ? ' · ' + groupText : ''}</span>
                    ${courtBadge}
                    ${playoffBadge}
                </div>
                <div class="sched-card-top-right">
                    ${myBadge}
                    ${statusBadge}
                </div>
            </div>
            <div class="sched-scoreboard">
                <div class="sched-sb-row ${winA ? 'is-winner' : ''} ${winB ? 'is-loser' : ''} ${favTeam && match.teamA === favTeam ? 'is-mine' : ''}">
                    <span class="sched-sb-name">${winA ? '<i class="fas fa-caret-right sched-win-arrow"></i>' : ''}${safeHtml(match.teamA)}</span>
                    <span class="sched-sb-score ${isLive ? 'score-live' : (winA ? 'score-win' : (isFinished ? 'score-lose' : 'score-pending'))}">${scoreA}</span>
                </div>
                <div class="sched-sb-row ${winB ? 'is-winner' : ''} ${winA ? 'is-loser' : ''} ${favTeam && match.teamB === favTeam ? 'is-mine' : ''}">
                    <span class="sched-sb-name">${winB ? '<i class="fas fa-caret-right sched-win-arrow"></i>' : ''}${safeHtml(match.teamB)}</span>
                    <span class="sched-sb-score ${isLive ? 'score-live' : (winB ? 'score-win' : (isFinished ? 'score-lose' : 'score-pending'))}">${scoreB}</span>
                </div>
            </div>
        </div>
    `;
}

function resetScheduleFilters() {
    activeScheduleCat = 'ALL';
    activeScheduleGroup = 'ALL';
    activeScheduleStatus = 'ALL';
    activeScheduleTime = 'ALL';
    activeScheduleCourt = 'ALL';
    scheduleOnlyMyTeam = false;
    scheduleSearchTerm = '';

    const sInput = document.getElementById('schedule-search-input');
    const sClear = document.getElementById('schedule-search-clear');
    if (sInput) sInput.value = '';
    if (sClear) sClear.style.display = 'none';

    const filterBar = document.getElementById('schedule-filter-bar');
    if (filterBar) {
        filterBar.querySelectorAll('.sched-filter-btn[data-cat]').forEach(b => {
            const isAll = b.dataset.cat === 'ALL';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-pressed', isAll ? 'true' : 'false');
        });
        const myBtn = document.getElementById('sched-my-team-btn');
        if (myBtn) {
            myBtn.classList.remove('active');
            myBtn.setAttribute('aria-pressed', 'false');
        }
    }
    renderSchedule(false);
}

let adminScheduleCat = 'ALL';
let adminScheduleSearch = '';
let adminSelectedMoveId = null;
let adminDraggedMatchId = null;

function renderSchedule(isAdmin = false) {
    const containerId = isAdmin ? 'admin-schedule-grid-container' : 'schedule-grid-container';
    const container = document.getElementById(containerId);
    if (!container) return;

    const favTeam = !isAdmin ? (localStorage.getItem('somospadel_my_team') || '') : '';

    // Renderizar barra de filtros y acciones en el Admin
    if (isAdmin) {
        const adminBar = document.getElementById('admin-schedule-toolbar');
        if (adminBar && !adminBar.dataset.initialized) {
            adminBar.dataset.initialized = 'true';
            const cats = ['ALL', ...(tournamentData.categories || [])];
            adminBar.innerHTML = `
                <div class="admin-sched-cats">
                    ${cats.map(c => {
                        const dot = c === 'ALL' ? '' : `<span class="sched-cat-dot" style="background:${getCategoryColorVar(c)};"></span>`;
                        return `<button type="button" class="admin-sched-cat-btn ${c === adminScheduleCat ? 'active' : ''}" data-cat="${safeHtml(c)}">${dot}${c === 'ALL' ? 'Todas' : safeHtml(c)}</button>`;
                    }).join('')}
                </div>
                <div class="admin-sched-actions">
                    <div class="admin-sched-search">
                        <i class="fas fa-search" style="color:#6b7280;font-size:0.8rem;"></i>
                        <input type="text" id="admin-sched-search-input" placeholder="Buscar jugador o pista..." value="${safeHtml(adminScheduleSearch)}">
                    </div>
                    <button type="button" class="admin-sched-new-btn" onclick="adminAddMatch('16:00', 'Pista 11')">
                        <i class="fas fa-plus"></i> Nuevo Partido
                    </button>
                </div>
            `;

            adminBar.querySelectorAll('.admin-sched-cat-btn[data-cat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    adminScheduleCat = btn.dataset.cat;
                    adminBar.querySelectorAll('.admin-sched-cat-btn').forEach(b => b.classList.toggle('active', b === btn));
                    renderSchedule(true);
                });
            });

            const aInput = document.getElementById('admin-sched-search-input');
            if (aInput) {
                aInput.addEventListener('input', (e) => {
                    adminScheduleSearch = e.target.value.trim();
                    renderSchedule(true);
                });
            }
        }
    }

    // Renderizar controles de filtro en la vista pública
    if (!isAdmin) {
        const filterBar = document.getElementById('schedule-filter-bar');
        if (filterBar && !filterBar.dataset.initialized) {
            filterBar.dataset.initialized = 'true';
            const cats = ['ALL', ...(tournamentData.categories || [])];
            filterBar.innerHTML = `
                <div class="schedule-controls-top">
                    <div class="schedule-view-switcher" role="tablist" aria-label="Modo de vista de programación">
                        <button type="button" class="sched-view-btn ${scheduleViewMode === 'time' ? 'active' : ''}" data-view="time">
                            <i class="far fa-clock"></i> Por Hora
                        </button>
                        <button type="button" class="sched-view-btn ${scheduleViewMode === 'court' ? 'active' : ''}" data-view="court">
                            <i class="fas fa-border-all"></i> Por Pista
                        </button>
                        <button type="button" class="sched-view-btn ${scheduleViewMode === 'grid' ? 'active' : ''}" data-view="grid">
                            <i class="fas fa-table"></i> Cuadrante
                        </button>
                    </div>
                    <div class="schedule-search-box">
                        <i class="fas fa-search"></i>
                        <input type="text" id="schedule-search-input" placeholder="Buscar jugador o pista..." value="${safeHtml(scheduleSearchTerm)}">
                        <button type="button" id="schedule-search-clear" class="sched-search-clear" aria-label="Limpiar búsqueda" style="display: ${scheduleSearchTerm ? 'flex' : 'none'};">&times;</button>
                    </div>
                </div>
                <div class="schedule-cat-filters" role="group" aria-label="Filtrar por categoría">
                    ${favTeam ? `<button type="button" id="sched-my-team-btn" class="sched-filter-btn sched-my-btn ${scheduleOnlyMyTeam ? 'active' : ''}" aria-pressed="${scheduleOnlyMyTeam ? 'true' : 'false'}"><i class="fas fa-star"></i> Mis partidos</button>` : ''}
                    ${cats.map(c => {
                        const dot = c === 'ALL' ? '' : `<span class="sched-cat-dot" style="background:${getCategoryColorVar(c)};"></span>`;
                        const isActive = c === activeScheduleCat;
                        return `<button type="button" class="sched-filter-btn ${isActive ? 'active' : ''}" data-cat="${safeHtml(c)}" aria-pressed="${isActive ? 'true' : 'false'}">${dot}${c === 'ALL' ? 'Todas' : safeHtml(c)}</button>`;
                    }).join('')}
                </div>
                <div id="schedule-group-filters" class="schedule-group-filters" role="group" aria-label="Filtrar por grupo de la categoría" style="display: none;"></div>
            `;

            filterBar.querySelectorAll('.sched-view-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    scheduleViewMode = btn.dataset.view;
                    filterBar.querySelectorAll('.sched-view-btn').forEach(b => b.classList.toggle('active', b === btn));
                    renderSchedule(false);
                });
            });

            filterBar.querySelectorAll('.sched-filter-btn[data-cat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeScheduleCat = btn.dataset.cat;
                    activeScheduleGroup = 'ALL';
                    filterBar.querySelectorAll('.sched-filter-btn[data-cat]').forEach(b => {
                        const isAct = b === btn;
                        b.classList.toggle('active', isAct);
                        b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
                    });
                    renderSchedule(false);
                });
            });

            const myBtn = document.getElementById('sched-my-team-btn');
            if (myBtn) {
                myBtn.addEventListener('click', () => {
                    scheduleOnlyMyTeam = !scheduleOnlyMyTeam;
                    myBtn.classList.toggle('active', scheduleOnlyMyTeam);
                    myBtn.setAttribute('aria-pressed', scheduleOnlyMyTeam ? 'true' : 'false');
                    renderSchedule(false);
                });
            }

            const sInput = document.getElementById('schedule-search-input');
            const sClear = document.getElementById('schedule-search-clear');
            if (sInput) {
                sInput.addEventListener('input', (e) => {
                    scheduleSearchTerm = e.target.value.trim();
                    if (sClear) sClear.style.display = scheduleSearchTerm ? 'flex' : 'none';
                    renderSchedule(false);
                });
            }
            if (sClear && sInput) {
                sClear.addEventListener('click', () => {
                    sInput.value = '';
                    scheduleSearchTerm = '';
                    sClear.style.display = 'none';
                    renderSchedule(false);
                    sInput.focus();
                });
            }
        }
    }

    const allMatches = tournamentData.matches || [];
    const normQuery = normalizeText(isAdmin ? adminScheduleSearch : scheduleSearchTerm);

    // Actualizar sub-filtros de grupos para la categoría seleccionada
    if (!isAdmin) {
        const groupBar = document.getElementById('schedule-group-filters');
        if (groupBar) {
            if (activeScheduleCat === 'ALL') {
                activeScheduleGroup = 'ALL';
                groupBar.style.display = 'none';
                groupBar.innerHTML = '';
            } else {
                const catMatches = allMatches.filter(m => m.category === activeScheduleCat);
                const catGroups = [...new Set(catMatches.filter(m => (!m.stage || m.stage === 'group') && m.group).map(m => m.group))].sort();
                const hasPlayoffs = catMatches.some(m => m.stage && m.stage !== 'group');

                if (catGroups.length === 0 && !hasPlayoffs) {
                    activeScheduleGroup = 'ALL';
                    groupBar.style.display = 'none';
                    groupBar.innerHTML = '';
                } else {
                    if (activeScheduleGroup !== 'ALL' && activeScheduleGroup !== 'PLAYOFFS' && !catGroups.includes(activeScheduleGroup)) {
                        activeScheduleGroup = 'ALL';
                    }
                    if (activeScheduleGroup === 'PLAYOFFS' && !hasPlayoffs) {
                        activeScheduleGroup = 'ALL';
                    }

                    const catColor = getCategoryColorVar(activeScheduleCat);
                    const formatGroupLabel = (g) => /^grupo\b/i.test(String(g).trim()) ? String(g).trim() : `Grupo ${String(g).trim()}`;
                    const groupBtnsHtml = [
                        `<span class="sched-group-label"><span class="sched-cat-dot" style="background:${catColor};"></span>Grupos de ${safeHtml(activeScheduleCat)}:</span>`,
                        `<button type="button" class="sched-group-btn ${activeScheduleGroup === 'ALL' ? 'active' : ''}" data-group="ALL" aria-pressed="${activeScheduleGroup === 'ALL' ? 'true' : 'false'}">Todos <span class="sched-group-count">${catMatches.length}</span></button>`,
                        ...catGroups.map(g => {
                            const count = catMatches.filter(m => (!m.stage || m.stage === 'group') && m.group === g).length;
                            const isAct = activeScheduleGroup === g;
                            return `<button type="button" class="sched-group-btn ${isAct ? 'active' : ''}" data-group="${safeHtml(g)}" aria-pressed="${isAct ? 'true' : 'false'}">${safeHtml(formatGroupLabel(g))} <span class="sched-group-count">${count}</span></button>`;
                        }),
                        hasPlayoffs ? (() => {
                            const pCount = catMatches.filter(m => m.stage && m.stage !== 'group').length;
                            const isAct = activeScheduleGroup === 'PLAYOFFS';
                            return `<button type="button" class="sched-group-btn sched-group-playoffs ${isAct ? 'active' : ''}" data-group="PLAYOFFS" aria-pressed="${isAct ? 'true' : 'false'}"><i class="fas fa-trophy"></i> Eliminatorias <span class="sched-group-count">${pCount}</span></button>`;
                        })() : ''
                    ].join('');

                    groupBar.style.setProperty('--active-cat-color', catColor);
                    groupBar.innerHTML = groupBtnsHtml;
                    groupBar.style.display = 'flex';

                    groupBar.querySelectorAll('.sched-group-btn[data-group]').forEach(btn => {
                        btn.addEventListener('click', () => {
                            activeScheduleGroup = btn.dataset.group;
                            renderSchedule(false);
                        });
                    });
                }
            }
        }
    }

    const baseFilteredMatches = isAdmin ? allMatches.filter(m => {
        if (adminScheduleCat !== 'ALL' && m.category !== adminScheduleCat) return false;
        if (normQuery) {
            return normalizeText(m.teamA).includes(normQuery) ||
                normalizeText(m.teamB).includes(normQuery) ||
                normalizeText(m.court).includes(normQuery) ||
                normalizeText(m.category).includes(normQuery) ||
                normalizeText(m.time).includes(normQuery);
        }
        return true;
    }) : allMatches.filter(m => {
        if (scheduleOnlyMyTeam && favTeam) {
            if (m.teamA !== favTeam && m.teamB !== favTeam) return false;
        }
        if (activeScheduleCat !== 'ALL' && m.category !== activeScheduleCat) return false;
        if (activeScheduleCat !== 'ALL' && activeScheduleGroup !== 'ALL') {
            if (activeScheduleGroup === 'PLAYOFFS') {
                if (!m.stage || m.stage === 'group') return false;
            } else {
                if ((m.stage && m.stage !== 'group') || m.group !== activeScheduleGroup) return false;
            }
        }
        if (normQuery) {
            return normalizeText(m.teamA).includes(normQuery) ||
                normalizeText(m.teamB).includes(normQuery) ||
                normalizeText(m.court).includes(normQuery) ||
                normalizeText(m.category).includes(normQuery) ||
                normalizeText(m.time).includes(normQuery);
        }
        return true;
    });

    const liveCount = baseFilteredMatches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play').length;
    const pendingCount = baseFilteredMatches.filter(m => m.status !== 'live' && m.status !== 'playing' && m.status !== 'in-play' && m.status !== 'finished').length;
    const finishedCount = baseFilteredMatches.filter(m => m.status === 'finished').length;

    const visibleMatches = isAdmin ? baseFilteredMatches : baseFilteredMatches.filter(m => {
        const isM_Live = m.status === 'live' || m.status === 'playing' || m.status === 'in-play';
        if (activeScheduleStatus === 'live') return isM_Live;
        if (activeScheduleStatus === 'finished') return m.status === 'finished';
        if (activeScheduleStatus === 'pending') return !isM_Live && m.status !== 'finished';
        return true;
    });

    const rawTimes = [...new Set([...allMatches.map(m => m.time || 'TBD'), "17:50", "18:20", "18:50"])];
    const uniqueTimes = rawTimes.sort((a, b) => {
        if (a === 'TBD') return 1;
        if (b === 'TBD') return -1;
        return a.localeCompare(b);
    });

    const timeSlots = uniqueTimes.length > 0 ? uniqueTimes : ["13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:30", "18:00", "18:30"];

    const uniqueCourts = sortCourtsList([...new Set(allMatches.map(m => m.court || 'Pista ?'))]);

    // Detectar franja horaria actual para resaltarla con "AHORA"
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let currentSlot = null;
    timeSlots.forEach(ts => {
        if (ts.includes(':')) {
            const [h, m] = ts.split(':').map(Number);
            const slotMins = h * 60 + m;
            if (nowMins >= slotMins && nowMins < slotMins + 30) {
                currentSlot = ts;
            }
        }
    });

    // --- VISTAS MÓVILES / AGENDA (POR HORA O POR PISTA) ---
    if (!isAdmin && (scheduleViewMode === 'time' || scheduleViewMode === 'court')) {
        container.classList.add('is-agenda-mode');

        const hasAnyFilter = activeScheduleCat !== 'ALL' || activeScheduleGroup !== 'ALL' || activeScheduleStatus !== 'ALL' || scheduleOnlyMyTeam || Boolean(normQuery) || activeScheduleTime !== 'ALL' || activeScheduleCourt !== 'ALL';

        const statusBarHtml = `
            <div class="sched-status-bar" role="tablist" aria-label="Filtrar por estado">
                <button type="button" class="sched-st-pill ${activeScheduleStatus === 'ALL' ? 'active' : ''}" data-status="ALL">
                    Todos <span>${baseFilteredMatches.length}</span>
                </button>
                ${liveCount > 0 ? `<button type="button" class="sched-st-pill st-live ${activeScheduleStatus === 'live' ? 'active' : ''}" data-status="live">
                    <span class="live-dot"></span> En juego <span>${liveCount}</span>
                </button>` : ''}
                ${pendingCount > 0 ? `<button type="button" class="sched-st-pill ${activeScheduleStatus === 'pending' ? 'active' : ''}" data-status="pending">
                    Pendientes <span>${pendingCount}</span>
                </button>` : ''}
                ${finishedCount > 0 ? `<button type="button" class="sched-st-pill ${activeScheduleStatus === 'finished' ? 'active' : ''}" data-status="finished">
                    Finalizados <span>${finishedCount}</span>
                </button>` : ''}
            </div>
        `;

        const summaryBarHtml = hasAnyFilter ? `
            <div class="sched-active-summary">
                <span>Mostrando <strong>${visibleMatches.length}</strong> de ${allMatches.length} partidos</span>
                <button type="button" class="sched-reset-btn" id="sched-reset-filters-btn"><i class="fas fa-times"></i> Borrar filtros</button>
            </div>
        ` : '';

        if (visibleMatches.length === 0) {
            container.innerHTML = `
                <div class="sched-agenda-wrapper">
                    ${statusBarHtml}
                    ${summaryBarHtml}
                    <div class="sched-empty-state">
                        <i class="far fa-calendar-times"></i>
                        <p>No hay partidos con estos filtros.</p>
                        <button type="button" class="sched-empty-reset" id="sched-empty-reset-btn">Ver toda la programación</button>
                    </div>
                </div>
            `;
            container.querySelectorAll('.sched-st-pill[data-status]').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeScheduleStatus = btn.dataset.status;
                    renderSchedule(false);
                });
            });
            const r1 = document.getElementById('sched-reset-filters-btn');
            const r2 = document.getElementById('sched-empty-reset-btn');
            if (r1) r1.addEventListener('click', resetScheduleFilters);
            if (r2) r2.addEventListener('click', resetScheduleFilters);
            return;
        }

        const buildSectionMeta = (matchesList) => {
            const l = matchesList.filter(m => m.status === 'live').length;
            const p = matchesList.filter(m => m.status !== 'live' && m.status !== 'finished').length;
            const f = matchesList.filter(m => m.status === 'finished').length;
            const parts = [];
            if (l > 0) parts.push(`<span class="meta-live"><span class="live-dot"></span> ${l} en juego</span>`);
            if (p > 0) parts.push(`<span class="meta-pend">${p} pend.</span>`);
            if (f > 0 && (l > 0 || p > 0)) parts.push(`<span class="meta-fin">${f} fin</span>`);
            if (parts.length === 0) return `<span class="sched-section-count">${matchesList.length} ${matchesList.length === 1 ? 'partido' : 'partidos'}</span>`;
            return `<span class="sched-section-meta">${parts.join(' · ')}</span>`;
        };

        if (scheduleViewMode === 'time') {
            const visibleTimes = [...new Set(visibleMatches.map(m => m.time || 'TBD'))].sort((a, b) => {
                if (a === 'TBD') return 1;
                if (b === 'TBD') return -1;
                return a.localeCompare(b);
            });

            if (activeScheduleTime !== 'ALL' && !visibleTimes.includes(activeScheduleTime)) {
                activeScheduleTime = 'ALL';
            }

            const chipsHtml = `
                <div class="schedule-sticky-chips-wrap">
                    <div class="schedule-quick-chips" role="tablist" aria-label="Filtrar por hora">
                        <button type="button" class="sched-chip ${activeScheduleTime === 'ALL' ? 'active' : ''}" data-time="ALL">
                            Todas <span class="chip-count">${visibleMatches.length}</span>
                        </button>
                        ${visibleTimes.map(t => {
                            const isNow = t === currentSlot;
                            const slotList = visibleMatches.filter(m => (m.time || 'TBD') === t);
                            const hasLive = slotList.some(m => m.status === 'live');
                            return `<button type="button" class="sched-chip ${activeScheduleTime === t ? 'active' : ''} ${isNow ? 'is-now' : ''} ${hasLive ? 'has-live' : ''}" data-time="${safeHtml(t)}">
                                ${hasLive ? '<span class="chip-live-dot"></span>' : (isNow ? '<span class="chip-now-dot"></span>' : '')}${safeHtml(t)} <span class="chip-count">${slotList.length}</span>
                            </button>`;
                        }).join('')}
                    </div>
                </div>
            `;

            const timesToRender = activeScheduleTime === 'ALL' ? visibleTimes : [activeScheduleTime];
            const myPriorityScheduleMatches = (!scheduleOnlyMyTeam && favTeam && activeScheduleTime === 'ALL' && !normQuery)
                ? visibleMatches
                    .filter(m => m.teamA === favTeam || m.teamB === favTeam)
                    .sort((a, b) => (a.time || 'ZZZ').localeCompare(b.time || 'ZZZ'))
                : [];
            const myPriorityHtml = myPriorityScheduleMatches.length > 0 ? `
                <div class="sched-group-section is-my-schedule-spotlight">
                    <div class="sched-section-header">
                        <div class="sched-section-title">
                            <i class="fas fa-star" style="color:#eab308;"></i>
                            <span>TUS HORARIOS Y PISTAS · ${safeHtml(favTeam)}</span>
                        </div>
                        <span class="sched-section-count">${myPriorityScheduleMatches.length} ${myPriorityScheduleMatches.length === 1 ? 'partido' : 'partidos'}</span>
                    </div>
                    <div class="sched-cards-list">
                        ${myPriorityScheduleMatches.map(m => buildScheduleCardHtml(m, 'court', favTeam)).join('')}
                    </div>
                </div>
            ` : '';

            const sectionsHtml = timesToRender.map(time => {
                const isNow = time === currentSlot;
                const slotMatches = visibleMatches
                    .filter(m => (m.time || 'TBD') === time)
                    .sort((a, b) => {
                        const aMine = favTeam && (a.teamA === favTeam || a.teamB === favTeam) ? 0 : 1;
                        const bMine = favTeam && (b.teamA === favTeam || b.teamB === favTeam) ? 0 : 1;
                        if (aMine !== bMine) return aMine - bMine;
                        const numA = parseInt(String(a.court || '').replace(/\D/g, '')) || 999;
                        const numB = parseInt(String(b.court || '').replace(/\D/g, '')) || 999;
                        return numA - numB;
                    });
                const hasLive = slotMatches.some(m => m.status === 'live');

                return `
                    <div class="sched-group-section ${isNow ? 'is-now-section' : ''} ${hasLive ? 'has-live-section' : ''}">
                        <div class="sched-section-header">
                            <div class="sched-section-title">
                                <i class="far fa-clock"></i>
                                <span>${safeHtml(time)}</span>
                                ${isNow ? '<span class="now-badge">AHORA</span>' : ''}
                            </div>
                            ${buildSectionMeta(slotMatches)}
                        </div>
                        <div class="sched-cards-list">
                            ${slotMatches.map(m => buildScheduleCardHtml(m, 'time', favTeam)).join('')}
                        </div>
                    </div>
                `;
            }).join('');

            container.innerHTML = `<div class="sched-agenda-wrapper">${statusBarHtml}${summaryBarHtml}${myPriorityHtml}${chipsHtml}${sectionsHtml}</div>`;

            container.querySelectorAll('.sched-chip[data-time]').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeScheduleTime = btn.dataset.time;
                    renderSchedule(false);
                });
            });
        } else {
            // Vista POR PISTA
            const visibleCourts = sortCourtsList([...new Set(visibleMatches.map(m => m.court || 'Pista ?'))]);

            if (activeScheduleCourt !== 'ALL' && !visibleCourts.includes(activeScheduleCourt)) {
                activeScheduleCourt = 'ALL';
            }

            const chipsHtml = `
                <div class="schedule-sticky-chips-wrap">
                    <div class="schedule-quick-chips" role="tablist" aria-label="Filtrar por pista">
                        <button type="button" class="sched-chip ${activeScheduleCourt === 'ALL' ? 'active' : ''}" data-court="ALL">
                            Todas <span class="chip-count">${visibleMatches.length}</span>
                        </button>
                        ${visibleCourts.map(c => {
                            const courtList = visibleMatches.filter(m => (m.court || 'Pista ?') === c);
                            const hasLive = courtList.some(m => m.status === 'live');
                            return `<button type="button" class="sched-chip ${activeScheduleCourt === c ? 'active' : ''} ${hasLive ? 'has-live' : ''}" data-court="${safeHtml(c)}">
                                ${hasLive ? '<span class="chip-live-dot"></span>' : ''}${safeHtml(c)} <span class="chip-count">${courtList.length}</span>
                            </button>`;
                        }).join('')}
                    </div>
                </div>
            `;

            const courtsToRender = activeScheduleCourt === 'ALL' ? visibleCourts : [activeScheduleCourt];
            const myCourtsSet = new Set(
                favTeam
                    ? visibleMatches.filter(m => m.teamA === favTeam || m.teamB === favTeam).map(m => m.court || 'Pista ?')
                    : []
            );
            const orderedCourtsToRender = activeScheduleCourt === 'ALL' && myCourtsSet.size > 0
                ? [
                    ...courtsToRender.filter(c => myCourtsSet.has(c)),
                    ...courtsToRender.filter(c => !myCourtsSet.has(c))
                ]
                : courtsToRender;

            const sectionsHtml = orderedCourtsToRender.map(court => {
                const courtMatches = visibleMatches
                    .filter(m => (m.court || 'Pista ?') === court)
                    .sort((a, b) => (a.time || 'ZZZ').localeCompare(b.time || 'ZZZ'));
                const hasLive = courtMatches.some(m => m.status === 'live');
                const isMyCourt = myCourtsSet.has(court);

                return `
                    <div class="sched-group-section ${hasLive ? 'has-live-section' : ''} ${isMyCourt ? 'is-my-court-section' : ''}">
                        <div class="sched-section-header">
                            <div class="sched-section-title">
                                <i class="fas fa-table-tennis"></i>
                                <span>${safeHtml(court)}</span>
                                ${isMyCourt ? '<span class="my-court-chip"><i class="fas fa-star"></i> JUEGAS AQUÍ</span>' : ''}
                            </div>
                            ${buildSectionMeta(courtMatches)}
                        </div>
                        <div class="sched-cards-list">
                            ${courtMatches.map(m => buildScheduleCardHtml(m, 'court', favTeam)).join('')}
                        </div>
                    </div>
                `;
            }).join('');

            container.innerHTML = `<div class="sched-agenda-wrapper">${statusBarHtml}${summaryBarHtml}${chipsHtml}${sectionsHtml}</div>`;

            container.querySelectorAll('.sched-chip[data-court]').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeScheduleCourt = btn.dataset.court;
                    renderSchedule(false);
                });
            });
        }

        container.querySelectorAll('.sched-st-pill[data-status]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeScheduleStatus = btn.dataset.status;
                renderSchedule(false);
            });
        });

        const resetBtn = document.getElementById('sched-reset-filters-btn');
        if (resetBtn) resetBtn.addEventListener('click', resetScheduleFilters);

        container.querySelectorAll('.sched-card[data-match-id]').forEach(card => {
            card.addEventListener('click', () => {
                const rawId = card.dataset.matchId;
                const matchObj = visibleMatches.find(m => String(m.id) === rawId);
                if (matchObj) navigateToMatch(matchObj.id);
            });
        });
        return;
    }

    // --- VISTA CUADRANTE CLÁSICA (ADMIN O MODO GRID) ---
    container.classList.remove('is-agenda-mode');

    let courts = Array.from({ length: 14 }, (_, i) => `Pista ${i + 1}`);
    uniqueCourts.forEach(c => { if (!courts.includes(c)) courts.push(c); });

    const hasPublicFilter = !isAdmin && (activeScheduleCat !== 'ALL' || activeScheduleGroup !== 'ALL' || Boolean(normQuery) || scheduleOnlyMyTeam);
    let displayTimes = timeSlots;
    let displayCourts = courts;
    if (hasPublicFilter && visibleMatches.length > 0) {
        displayTimes = timeSlots.filter(t => visibleMatches.some(m => (m.time || 'TBD') === t));
        displayCourts = courts.filter(c => visibleMatches.some(m => (m.court || 'Pista ?') === c));
    }

    const viewportW = (typeof window !== 'undefined') ? window.innerWidth : 1200;
    const isMobileGrid = !isAdmin && viewportW <= 640;
    const pageSize = isMobileGrid ? 2 : (viewportW <= 1024 ? 4 : 6);
    const canPaginate = !isAdmin && displayCourts.length > pageSize;
    const usePagedView = canPaginate && !scheduleGridShowAll;

    let visibleCourts = displayCourts;
    let pagerHtml = '';

    if (canPaginate) {
        const totalPages = Math.ceil(displayCourts.length / pageSize);
        if (scheduleGridPage >= totalPages) scheduleGridPage = totalPages - 1;
        if (scheduleGridPage < 0) scheduleGridPage = 0;

        if (usePagedView) {
            const startIdx = scheduleGridPage * pageSize;
            visibleCourts = displayCourts.slice(startIdx, startIdx + pageSize);
        }

        const shortCourtLabel = (name) => {
            const m = String(name || '').match(/(\d+)/);
            return m ? `P${m[1]}` : String(name || '').slice(0, 6);
        };

        const pageButtons = Array.from({ length: totalPages }, (_, idx) => {
            const slice = displayCourts.slice(idx * pageSize, idx * pageSize + pageSize);
            const firstL = shortCourtLabel(slice[0]);
            const lastL = shortCourtLabel(slice[slice.length - 1]);
            const label = slice.length > 1 ? `${firstL}–${lastL}` : firstL;
            const isAct = usePagedView && idx === scheduleGridPage;
            return `<button type="button" class="sgp-page-btn ${isAct ? 'active' : ''}" data-grid-page="${idx}">${safeHtml(label)}</button>`;
        }).join('');

        pagerHtml = `
            <div class="schedule-grid-pager">
                <div class="sgp-nav-row">
                    <button type="button" class="sgp-arrow-btn" data-grid-dir="-1" ${(!usePagedView || scheduleGridPage === 0) ? 'disabled' : ''} aria-label="Pistas anteriores">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <div class="sgp-pages-scroll">${pageButtons}</div>
                    <button type="button" class="sgp-arrow-btn" data-grid-dir="1" ${(!usePagedView || scheduleGridPage >= totalPages - 1) ? 'disabled' : ''} aria-label="Siguientes pistas">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                    <button type="button" class="sgp-mode-btn ${scheduleGridShowAll ? 'active' : ''}" data-grid-toggle-all="1" title="${scheduleGridShowAll ? 'Volver a vista por bloques sin recorte' : 'Ver todas las pistas con scroll horizontal'}">
                        <i class="fas ${scheduleGridShowAll ? 'fa-compress-alt' : 'fa-expand-alt'}"></i>
                        <span>${scheduleGridShowAll ? 'Compacto' : 'Todas'}</span>
                    </button>
                </div>
            </div>
        `;
    }

    container.classList.toggle('is-paged-grid', !isAdmin && (!canPaginate || usePagedView));

    const gridCols = isAdmin
        ? `62px repeat(${visibleCourts.length}, minmax(0, 1fr))`
        : (usePagedView || !canPaginate)
            ? `${isMobileGrid ? '62px' : '82px'} repeat(${visibleCourts.length}, minmax(0, 1fr))`
            : `86px repeat(${visibleCourts.length}, minmax(175px, 1fr))`;

    container.innerHTML = `${pagerHtml}<div class="schedule-grid-scroll"><div class="schedule-grid" id="${isAdmin ? 'admin-' : ''}main-schedule-grid" style="grid-template-columns: ${gridCols};"></div></div>`;

    if (canPaginate) {
        container.querySelectorAll('.sgp-page-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                scheduleGridShowAll = false;
                scheduleGridPage = Number(btn.dataset.gridPage) || 0;
                renderSchedule(false);
            });
        });
        container.querySelectorAll('.sgp-arrow-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const dir = Number(btn.dataset.gridDir) || 0;
                scheduleGridShowAll = false;
                scheduleGridPage += dir;
                renderSchedule(false);
            });
        });
        const toggleAllBtn = container.querySelector('[data-grid-toggle-all]');
        if (toggleAllBtn) {
            toggleAllBtn.addEventListener('click', () => {
                scheduleGridShowAll = !scheduleGridShowAll;
                renderSchedule(false);
            });
        }
    }

    const grid = document.getElementById(`${isAdmin ? 'admin-' : ''}main-schedule-grid`);

    const timeHeader = document.createElement('div');
    timeHeader.className = 'grid-header-cell time-column-header';
    timeHeader.textContent = 'HORA';
    grid.appendChild(timeHeader);

    visibleCourts.forEach(court => {
        const courtHeader = document.createElement('div');
        courtHeader.className = 'grid-header-cell';
        courtHeader.textContent = court;
        grid.appendChild(courtHeader);
    });

    const scheduleMap = {};
    visibleMatches.forEach(m => {
        const key = `${m.time || 'TBD'}-${m.court || 'Pista ?'}`;
        if (!scheduleMap[key]) scheduleMap[key] = [];
        scheduleMap[key].push(m);
    });

    const AMERICANA_SLOTS = {
        '16:10': ['Pista 8', 'Pista 9'],
        '16:50': ['Pista 7', 'Pista 8', 'Pista 9', 'Pista 10'],
        '17:20': ['Pista 5', 'Pista 6', 'Pista 7', 'Pista 8', 'Pista 9', 'Pista 10'],
        '17:50': ['Pista 5', 'Pista 6', 'Pista 7', 'Pista 8', 'Pista 9', 'Pista 10']
    };

    displayTimes.forEach(time => {
        const isNow = time === currentSlot;
        const endTime = (time && time.includes(':')) ? addTime(time, time === '16:10' ? 40 : 30) : '';
        const timeRangeHtml = endTime
            ? `<div style="line-height:1.15;"><strong>${safeHtml(time)}</strong><div style="font-size:0.72em;opacity:0.72;font-weight:700;">a ${safeHtml(endTime)}</div></div>`
            : safeHtml(time);
        const timeCell = document.createElement('div');
        timeCell.className = `time-cell ${isNow ? 'time-cell-now' : ''}`;
        timeCell.innerHTML = isNow ? `${timeRangeHtml}<span class="now-badge">AHORA</span>` : timeRangeHtml;
        grid.appendChild(timeCell);

        visibleCourts.forEach(court => {
            const matches = scheduleMap[`${time}-${court}`] || [];
            const cell = document.createElement('div');
            cell.className = `grid-match-cell ${isNow ? 'grid-cell-now' : ''}`;

            if (isAdmin) {
                cell.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                    cell.classList.add('drag-over');
                });
                cell.addEventListener('dragleave', (e) => {
                    if (!cell.contains(e.relatedTarget)) cell.classList.remove('drag-over');
                });
                cell.addEventListener('drop', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    cell.classList.remove('drag-over');
                    const rawId = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || adminDraggedMatchId;
                    adminDraggedMatchId = null;
                    if (rawId) adminMoveMatch(rawId, time, court);
                });
                if (adminSelectedMoveId !== null) {
                    cell.classList.add('move-target-cell');
                    cell.addEventListener('click', (e) => {
                        if (e.target.closest('button')) return;
                        e.stopPropagation();
                        const idToMove = adminSelectedMoveId;
                        adminSelectedMoveId = null;
                        adminMoveMatch(idToMove, time, court);
                    });
                }
            }

            if (matches.length > 0) {
                matches.forEach(match => {
                    const catClass = getCategoryClass(match.category);
                    const stageClass = match.stage ? `pill-stage-${match.stage}` : '';
                    const statusClass = match.status === 'live' ? 'pill-live' : (match.status === 'finished' ? 'pill-finished' : '');
                    const isMyMatch = Boolean(favTeam && (match.teamA === favTeam || match.teamB === favTeam));
                    const isSelectedToMove = isAdmin && adminSelectedMoveId !== null && String(adminSelectedMoveId) === String(match.id);

                    const pill = document.createElement('div');
                    pill.className = `schedule-match-pill pill-cat-${catClass} ${stageClass} ${statusClass} ${isMyMatch ? 'pill-my-match' : ''} ${isSelectedToMove ? 'is-move-selected' : ''}`;
                    if (isAdmin) {
                        pill.setAttribute('draggable', 'true');
                        pill.title = 'Arrastra para mover a otra pista/hora o haz clic para editar';
                        pill.addEventListener('dragstart', (e) => {
                            adminDraggedMatchId = String(match.id);
                            if (e.dataTransfer) {
                                e.dataTransfer.setData('text/plain', String(match.id));
                                e.dataTransfer.effectAllowed = 'move';
                            }
                            pill.classList.add('is-dragging');
                        });
                        pill.addEventListener('dragend', () => {
                            adminDraggedMatchId = null;
                            pill.classList.remove('is-dragging');
                            document.querySelectorAll('.grid-match-cell.drag-over').forEach(c => c.classList.remove('drag-over'));
                        });
                    }
                    pill.onclick = (ev) => {
                        if (ev.target.closest('button')) return;
                        if (isAdmin) {
                            if (adminSelectedMoveId !== null) {
                                ev.stopPropagation();
                                const idToMove = adminSelectedMoveId;
                                adminSelectedMoveId = null;
                                if (String(idToMove) === String(match.id)) {
                                    renderSchedule(true);
                                    return;
                                }
                                adminMoveMatch(idToMove, time, court);
                                return;
                            }
                            adminEditMatch(match.id);
                        } else {
                            navigateToMatch(match.id);
                        }
                    };

                    let scoreHtml = '';
                    if (isAdmin) {
                        const isFin = match.status === 'finished';
                        const isLive = match.status === 'live';
                        const disAttr = isFin ? 'disabled' : '';
                        const stCls = match.status === 'pending' ? 'is-start' : (isLive ? 'is-finish' : 'is-reopen');
                        const stTxt = match.status === 'pending' ? '▶ INICIAR' : (isLive ? '✔ FINALIZAR' : '↺ REABRIR');
                        scoreHtml = `
                            <div class="sched-inline-controls" onclick="event.stopPropagation()">
                                ${isFin ? '<div class="sic-finished-banner">✔ FINALIZADO</div>' : ''}
                                <div class="sic-scoreboard">
                                    <div class="sic-row sic-row-a">
                                        <span class="sic-label sic-badge-a">A</span>
                                        <div class="sic-stepper">
                                            <button type="button" class="sic-btn sic-minus" ${disAttr} onclick="updateScore(${match.id}, 'teamA', -1)" aria-label="Restar juego A">−</button>
                                            <strong class="sic-score-val" data-score-a="${match.id}">${match.scoreA ?? 0}</strong>
                                            <button type="button" class="sic-btn sic-plus" ${disAttr} onclick="updateScore(${match.id}, 'teamA', 1)" aria-label="Sumar juego A">+</button>
                                        </div>
                                    </div>
                                    <div class="sic-row sic-row-b">
                                        <span class="sic-label sic-badge-b">B</span>
                                        <div class="sic-stepper">
                                            <button type="button" class="sic-btn sic-minus" ${disAttr} onclick="updateScore(${match.id}, 'teamB', -1)" aria-label="Restar juego B">−</button>
                                            <strong class="sic-score-val" data-score-b="${match.id}">${match.scoreB ?? 0}</strong>
                                            <button type="button" class="sic-btn sic-plus" ${disAttr} onclick="updateScore(${match.id}, 'teamB', 1)" aria-label="Sumar juego B">+</button>
                                        </div>
                                    </div>
                                </div>
                                <div class="sic-actions-row">
                                    <button type="button" class="sic-status-btn ${stCls}" onclick="toggleMatchStatus('${String(match.id).replace(/'/g, "\\'")}')">${stTxt}</button>
                                    ${(isLive || isFin) ? `<button type="button" class="sic-move-btn" title="Restablecer partido a Pendiente (0-0)" onclick="resetMatchToPending('${String(match.id).replace(/'/g, "\\'")}')" style="background:rgba(239,68,68,0.18);color:#fecaca;border-color:rgba(248,113,113,0.45);">↺</button>` : ''}
                                    <button type="button" class="sic-move-btn ${isSelectedToMove ? 'is-active' : ''}" title="Mover partido a otra pista u hora" onclick="toggleAdminMoveMatch('${String(match.id).replace(/'/g, "\\'")}')">${isSelectedToMove ? '✕' : '⇄'}</button>
                                </div>
                            </div>
                        `;
                    } else if (match.status === 'finished' || match.status === 'live') {
                        scoreHtml = `<div class="sm-pill-score">${match.scoreA ?? 0} - ${match.scoreB ?? 0}</div>`;
                    }

                    pill.innerHTML = `
                        <div class="sm-pill-header">
                            <span class="sm-pill-cat">${isMyMatch ? '⭐ ' : ''}${safeHtml(match.category)}</span>
                            <span class="sm-pill-group">${match.group ? 'G.' + safeHtml(match.group) : safeHtml(match.matchName || '')}</span>
                        </div>
                        <div class="sm-pill-players">
                            <div class="sm-pill-team">${isAdmin ? '<span class="sic-team-tag sic-badge-a">A</span>' : ''}${safeHtml(match.teamA)}</div>
                            <div class="sm-pill-vs">vs</div>
                            <div class="sm-pill-team">${isAdmin ? '<span class="sic-team-tag sic-badge-b">B</span>' : ''}${safeHtml(match.teamB)}</div>
                        </div>
                        ${scoreHtml}
                    `;
                    cell.appendChild(pill);
                });
            } else if ((AMERICANA_SLOTS[time] || []).includes(court)) {
                const amCard = document.createElement('div');
                amCard.className = 'schedule-match-pill americana-slot-pill';
                amCard.style.cssText = 'background: linear-gradient(135deg, #06b6d4 0%, #0284c7 100%); color: #ffffff; border: 1.5px solid #67e8f9; border-radius: 10px; padding: 0.5rem 0.55rem; text-align: center; box-shadow: 0 3px 10px rgba(6,182,212,0.22); display: flex; flex-direction: column; justify-content: center; gap: 0.2rem; min-height: 64px;';
                amCard.innerHTML = `
                    <div style="font-weight: 900; font-size: 0.78rem; letter-spacing: 0.04em; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                        <span>🎾</span><span>AMERICANA</span>
                    </div>
                    <div style="font-size: 0.68rem; font-weight: 700; opacity: 0.92; line-height: 1.15;">Consolación · Apúntate en mesa</div>
                    ${isAdmin ? `<div style="margin-top: 0.15rem; font-size: 0.62rem; opacity: 0.85; font-weight: 800;">${adminSelectedMoveId !== null ? '⬇ Clic para mover aquí' : '+ Clic para añadir partido'}</div>` : ''}
                `;
                if (isAdmin) {
                    amCard.style.cursor = 'pointer';
                    amCard.onclick = (ev) => {
                        if (adminSelectedMoveId !== null) {
                            ev.stopPropagation();
                            const idToMove = adminSelectedMoveId;
                            adminSelectedMoveId = null;
                            adminMoveMatch(idToMove, time, court);
                            return;
                        }
                        adminAddMatch(time, court);
                    };
                }
                cell.appendChild(amCard);
            } else if (isAdmin) {
                const addBtn = document.createElement('div');
                addBtn.className = 'admin-add-slot';
                addBtn.onclick = (ev) => {
                    if (adminSelectedMoveId !== null) {
                        ev.stopPropagation();
                        const idToMove = adminSelectedMoveId;
                        adminSelectedMoveId = null;
                        adminMoveMatch(idToMove, time, court);
                        return;
                    }
                    adminAddMatch(time, court);
                };
                addBtn.innerHTML = adminSelectedMoveId !== null
                    ? `<i class="fas fa-arrow-down"></i> MOVER AQUÍ`
                    : `<i class="fas fa-plus-circle"></i> ADD`;
                cell.appendChild(addBtn);
            }
            grid.appendChild(cell);
        });
    });
}

function adminAddMatch(time, court) {
    if (typeof window.openAdminMatchModal === 'function') {
        window.openAdminMatchModal(null, time, court);
        return;
    }
    const newMatch = {
        id: Date.now(),
        category: tournamentData.categories[0] || "4ª Mixta",
        group: "A",
        stage: "group",
        time: time || "13:30",
        court: court || "Pista 1",
        teamA: "TBD",
        teamB: "TBD",
        scoreA: null,
        scoreB: null,
        status: "pending"
    };
    tournamentData.matches.push(newMatch);
    saveState().then(() => refreshAdminView());
}

function adminEditMatch(matchId) {
    if (typeof window.openAdminMatchModal === 'function') {
        window.openAdminMatchModal(matchId);
        return;
    }
}

function toggleAdminMoveMatch(matchId) {
    if (adminSelectedMoveId !== null && String(adminSelectedMoveId) === String(matchId)) {
        adminSelectedMoveId = null;
        showToast('Movimiento cancelado', 'info', 2000);
    } else {
        adminSelectedMoveId = String(matchId);
        showToast('Haz clic en la celda destino (pista/hora) para mover o intercambiar', 'info', 4000);
    }
    renderSchedule(true);
}

function adminMoveMatch(matchId, newTime, newCourt) {
    const match = (tournamentData.matches || []).find(m => String(m.id) === String(matchId));
    if (!match) return;
    if (match.time === newTime && match.court === newCourt) return;

    const prevTime = match.time;
    const prevCourt = match.court;
    const targetMatches = (tournamentData.matches || []).filter(m => String(m.id) !== String(matchId) && m.time === newTime && m.court === newCourt);

    if (typeof pushUndoSnapshot === 'function') {
        pushUndoSnapshot(match, `Mover ${match.teamA} vs ${match.teamB}`);
    }

    let msg = `Partido movido a ${newCourt} (${newTime})`;
    if (targetMatches.length === 1) {
        // Intercambiar directamente con el partido que estaba en la celda destino
        const other = targetMatches[0];
        other.time = prevTime;
        other.court = prevCourt;
        match.time = newTime;
        match.court = newCourt;
        msg = `Intercambiado: ${prevCourt} (${prevTime}) ↔ ${newCourt} (${newTime})`;
    } else {
        match.time = newTime;
        match.court = newCourt;
    }

    saveState().then(() => {
        showToast(msg, 'success', 3500);
        if (typeof refreshAdminView === 'function') refreshAdminView();
        else renderSchedule(true);
    });
}

window.syncOfficialPlayoffSchedule = function () {
    if (!tournamentData || !Array.isArray(tournamentData.matches)) return;

    const OFFICIAL_PLAYOFFS = {
        "3ª Mixta": {
            s_time: "16:10", s_courts: ["Pista 2", "Pista 3"],
            f_time: "16:50", f_court: "Pista 1"
        },
        "3ª Masculina": {
            s_time: "16:10", s_courts: ["Pista 5", "Pista 6"],
            f_time: "16:50", f_court: "Pista 2"
        },
        "4ª Masculina": {
            s_time: "16:50", s_courts: ["Pista 3", "Pista 4"],
            f_time: "17:20", f_court: "Pista 2"
        },
        "4ª Femenina": {
            s_time: "16:50", s_courts: ["Pista 5", "Pista 6"],
            f_time: "17:50", f_court: "Pista 3"
        },
        "4ª Mixta": {
            q_time: "16:10", q_courts: ["Pista 1", "Pista 4", "Pista 7", "Pista 10"],
            s_time: "17:20", s_courts: ["Pista 3", "Pista 4"],
            f_time: "17:50", f_court: "Pista 2"
        }
    };

    // 1. Eliminar partidos fantasma TBD vs TBD en fase de grupos creados por error
    const beforeCount = tournamentData.matches.length;
    tournamentData.matches = tournamentData.matches.filter(m =>
        !(m.stage === 'group' && String(m.teamA || '').trim().toUpperCase() === 'TBD' && String(m.teamB || '').trim().toUpperCase() === 'TBD')
    );
    const removedCount = beforeCount - tournamentData.matches.length;

    const normStr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

    // 2. Corregir solapamientos de 3ª Mixta en Fase de Grupos (1 partido por pista: G.A en P11-P12, G.B en P13-P14)
    const mix3ByTime = {};
    tournamentData.matches.forEach(m => {
        const nc = normStr(m.category);
        if (nc.includes('3') && nc.includes('mix') && (!m.stage || m.stage === 'group')) {
            const t = m.time || 'TBD';
            if (!mix3ByTime[t]) mix3ByTime[t] = [];
            mix3ByTime[t].push(m);
        }
    });
    let fixedGroupCourts = 0;
    Object.values(mix3ByTime).forEach(list => {
        const getGrp = (m) => {
            const g = normStr(m.group).replace(/^grupo\s*/i, '').replace(/^g\.?\s*/i, '').toUpperCase();
            return g;
        };
        const gA = list.filter(m => getGrp(m) === 'A');
        const gB = list.filter(m => getGrp(m) === 'B');
        const others = list.filter(m => !['A', 'B'].includes(getGrp(m)));
        const courtsA = ['Pista 11', 'Pista 12'];
        const courtsB = ['Pista 13', 'Pista 14'];
        gA.forEach((m, idx) => {
            const target = courtsA[idx] || `Pista ${11 + idx}`;
            if (m.court !== target) { m.court = target; fixedGroupCourts++; }
        });
        gB.forEach((m, idx) => {
            const target = courtsB[idx] || `Pista ${13 + idx}`;
            if (m.court !== target) { m.court = target; fixedGroupCourts++; }
        });
        others.forEach((m, idx) => {
            const target = `Pista ${11 + gA.length + gB.length + idx}`;
            if (m.court !== target) { m.court = target; fixedGroupCourts++; }
        });
    });

    // 3. Reasignar pistas y horarios oficiales a cada eliminatoria
    let updatedCount = 0;
    tournamentData.matches.forEach(m => {
        const nc = normStr(m.category);
        const cfgKey = Object.keys(OFFICIAL_PLAYOFFS).find(k => normStr(k) === nc);
        const cfg = cfgKey ? OFFICIAL_PLAYOFFS[cfgKey] : null;
        if (!cfg || !m.stage || m.stage === 'group') return;

        const name = String(m.matchName || '').toLowerCase();
        if (m.stage === 'quarters' || name.includes('cuarto')) {
            const idx = (parseInt(name.replace(/\D+/g, ''), 10) || 1) - 1;
            if (cfg.q_time) m.time = cfg.q_time;
            if (cfg.q_courts && cfg.q_courts[idx]) m.court = cfg.q_courts[idx];
            updatedCount++;
        } else if (m.stage === 'semis' || name.includes('semi')) {
            const idx = (parseInt(name.replace(/\D+/g, ''), 10) || 1) - 1;
            if (cfg.s_time) m.time = cfg.s_time;
            if (cfg.s_courts && cfg.s_courts[idx]) m.court = cfg.s_courts[idx];
            updatedCount++;
        } else if (m.stage === 'final' || name.includes('final')) {
            if (cfg.f_time) m.time = cfg.f_time;
            if (cfg.f_court) m.court = cfg.f_court;
            updatedCount++;
        }
    });

    saveState().then(() => {
        const parts = [`${updatedCount} eliminatorias`];
        if (fixedGroupCourts > 0) parts.push(`${fixedGroupCourts} pistas de 3ª Mixta separadas`);
        if (removedCount > 0) parts.push(`${removedCount} TBD eliminado(s)`);
        showToast(`✅ Horario oficial aplicado: ${parts.join(', ')}.`, 'success', 4500);
        if (typeof refreshAdminView === 'function') refreshAdminView();
        else renderSchedule(true);
    });
};

// Vista rápida "Ahora en Pistas" (Pista 1 a 14) para móvil/tablet en pista
function renderAdminCourtsView() {
    const container = document.getElementById('admin-courts-view');
    if (!container) return;

    const allMatches = tournamentData.matches || [];
    const uniqueCourts = [...new Set(allMatches.map(m => m.court || 'Pista ?'))];
    let courts = Array.from({ length: 14 }, (_, i) => `Pista ${i + 1}`);
    uniqueCourts.forEach(c => { if (c && !courts.includes(c)) courts.push(c); });

    container.innerHTML = '';

    courts.forEach(court => {
        const courtMatches = allMatches
            .filter(m => m.court === court)
            .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

        const liveMatch = courtMatches.find(m => m.status === 'live');
        const nextMatch = courtMatches.find(m => m.status === 'pending');
        const activeMatch = liveMatch || nextMatch || courtMatches[courtMatches.length - 1];
        const finishedCount = courtMatches.filter(m => m.status === 'finished').length;

        const card = document.createElement('div');
        const activeCatSlug = activeMatch ? getCategoryClass(activeMatch.category) : 'default';
        card.className = `admin-court-card ${activeMatch ? 'cat-card-' + activeCatSlug : ''} ${liveMatch ? 'court-is-live' : (!activeMatch || activeMatch.status === 'finished' ? 'court-is-free' : '')}`;

        if (!activeMatch) {
            card.innerHTML = `
                <div class="acc-header">
                    <span class="acc-court-name"><i class="fas fa-table-tennis"></i> ${safeHtml(court)}</span>
                    <span class="acc-badge free">LIBRE</span>
                </div>
                <div class="acc-empty">Sin partidos asignados</div>
            `;
        } else {
            const isLive = activeMatch.status === 'live';
            const isFin = activeMatch.status === 'finished';
            const badgeClass = isLive ? 'live' : (isFin ? 'free' : 'next');
            const badgeText = isLive ? '🔴 EN JUEGO' : (isFin ? '✅ COMPLETADA' : `🕒 PRÓX: ${activeMatch.time}`);

            const scoreDisabledAttr = isFin ? 'disabled style="opacity:0.35; cursor:not-allowed;" title="Pulsa REABRIR para modificar el marcador"' : '';

            card.innerHTML = `
                <div class="acc-header">
                    <span class="acc-court-name">${safeHtml(court)}</span>
                    <span class="acc-badge ${badgeClass}">${badgeText}</span>
                </div>
                <div class="acc-meta">
                    <span style="display:inline-flex; align-items:center; gap:0.4rem;">
                        <span class="amc-cat">${safeHtml(activeMatch.category)}</span>
                        <span>${activeMatch.group ? 'G.' + safeHtml(activeMatch.group) : (activeMatch.matchName ? safeHtml(activeMatch.matchName) : '')}</span>
                    </span>
                    <span>${finishedCount}/${courtMatches.length} jugados</span>
                </div>
                <div class="amc-body" style="padding: 1rem 1.1rem;">
                    <div class="amc-team-row">
                        <span class="amc-team-name editable" onclick="editTeamName(${activeMatch.id}, 'teamA')" title="Toca para editar nombre permanentemente">${safeHtml(activeMatch.teamA)}</span>
                        <div class="amc-score-control">
                            <button type="button" class="ctrl-btn btn-minus" ${scoreDisabledAttr} onclick="updateScore(${activeMatch.id}, 'teamA', -1)" aria-label="Restar juego A">-</button>
                            <span class="score-val" data-score-a="${activeMatch.id}">${activeMatch.scoreA ?? 0}</span>
                            <button type="button" class="ctrl-btn btn-plus" ${scoreDisabledAttr} onclick="updateScore(${activeMatch.id}, 'teamA', 1)" aria-label="Sumar juego A">+</button>
                        </div>
                    </div>
                    <div class="amc-team-row">
                        <span class="amc-team-name editable" onclick="editTeamName(${activeMatch.id}, 'teamB')" title="Toca para editar nombre permanentemente">${safeHtml(activeMatch.teamB)}</span>
                        <div class="amc-score-control">
                            <button type="button" class="ctrl-btn btn-minus" ${scoreDisabledAttr} onclick="updateScore(${activeMatch.id}, 'teamB', -1)" aria-label="Restar juego B">-</button>
                            <span class="score-val" data-score-b="${activeMatch.id}">${activeMatch.scoreB ?? 0}</span>
                            <button type="button" class="ctrl-btn btn-plus" ${scoreDisabledAttr} onclick="updateScore(${activeMatch.id}, 'teamB', 1)" aria-label="Sumar juego B">+</button>
                        </div>
                    </div>
                </div>
                <div class="amc-footer">
                    <div style="display:flex; gap:0.4rem;">
                        <button class="btn-reopen btn-icon-edit" onclick="adminEditMatch(${activeMatch.id})" title="Editar partido"><i class="fas fa-pen"></i> Editar</button>
                        <button class="btn-reopen" onclick="delayCourtMatches('${safeHtml(court)}', 10)" title="Retrasar 10 min los partidos pendientes de esta pista">+10m</button>
                    </div>
                    <button class="btn-reopen ${activeMatch.status === 'pending' ? 'btn-action-start' : (isLive ? 'btn-action-finish' : 'btn-action-reopen')}" onclick="toggleMatchStatus(${activeMatch.id})">
                        ${activeMatch.status === 'pending' ? '▶ INICIAR' : (isLive ? '✔ FINALIZAR' : '↺ REABRIR')}
                    </button>
                </div>
            `;
        }
        container.appendChild(card);
    });
}

function getCategoryClass(cat) {
    if (!cat) return 'default';
    if (cat.includes('4ª Femenina')) return '4fem';
    if (cat.includes('3ª Femenina')) return '3fem';
    if (cat.includes('4ª Mixta')) return '4mix';
    if (cat.includes('4ª Masculina')) return '4masc';
    if (cat.includes('3ª Mixta')) return '3mix';
    if (cat.includes('3ª Masculina')) return '3masc';
    return 'default';
}

// --- PROBABILIDADES DE PLAYOFF (Monte Carlo con caché ligera) ---
var playoffProbCache = { data: null, ts: 0 };

function invalidatePlayoffProbCache() {
    playoffProbCache = { data: null, ts: 0 };
}

function getCachedPlayoffProbabilities() {
    if (typeof window.simulatePlayoffProbabilities !== 'function' || typeof window.calculateEloRatings !== 'function' || typeof calculateTeamStats !== 'function') {
        return null;
    }
    const now = Date.now();
    if (playoffProbCache.data && (now - playoffProbCache.ts) < 20000) {
        return playoffProbCache.data;
    }
    try {
        const teamStats = calculateTeamStats(tournamentData);
        const elo = window.calculateEloRatings(teamStats);
        playoffProbCache.data = window.simulatePlayoffProbabilities(tournamentData, elo, 250);
        playoffProbCache.ts = now;
        return playoffProbCache.data;
    } catch (e) {
        console.warn("Playoff prob calculation skipped:", e);
        return null;
    }
}

// --- MODO "MI PAREJA" & MODO "ESPECTADOR" ---
const SPECTATOR_STORAGE_KEY = 'somospadel_spectator_mode';
let hubFinderExpanded = false;

function isSpectatorMode() {
    return localStorage.getItem(SPECTATOR_STORAGE_KEY) === '1';
}
window.isSpectatorMode = isSpectatorMode;

function setSpectatorMode() {
    if (typeof triggerHaptic === 'function') triggerHaptic(12);
    localStorage.removeItem('somospadel_my_team');
    localStorage.setItem(SPECTATOR_STORAGE_KEY, '1');
    hubFinderExpanded = false;
    lastSyncedFavoriteTeam = null;
    scheduleOnlyMyTeam = false;

    const filterBar = document.getElementById('schedule-filter-bar');
    if (filterBar) delete filterBar.dataset.initialized;

    const hubTab = document.getElementById('hub-tab');
    const myTeamBanner = document.getElementById('my-team-banner');
    if (myTeamBanner && hubTab) {
        const isHubActive = hubTab.classList.contains('active-tab') && hubTab.style.display !== 'none';
        myTeamBanner.style.display = isHubActive ? 'none' : 'block';
    }

    refreshAllCategoryTabsUI();
    renderMyTeamBanner();
    renderPlayerHub();
    renderStandings();
    renderMatches();
    renderSchedule(false);
    renderBrackets();
    renderTicker();
    try {
        if (typeof initStats === 'function' && document.getElementById('stats-tab')?.style.display !== 'none') {
            initStats();
        }
    } catch (_) {}
    showToast('👀 Modo Espectador activado: viendo todo el torneo en vivo', 'info', 2600);
}
window.setSpectatorMode = setSpectatorMode;

function toggleHubPairFinder(forceState) {
    hubFinderExpanded = typeof forceState === 'boolean' ? forceState : !hubFinderExpanded;
    renderPlayerHub();
    if (hubFinderExpanded) {
        setTimeout(() => {
            const inp = document.getElementById('hub-team-search');
            if (inp) inp.focus();
        }, 60);
    }
}
window.toggleHubPairFinder = toggleHubPairFinder;

function getAllUniqueTeams() {
    if (!tournamentData || !Array.isArray(tournamentData.matches)) return [];
    const map = new Map();
    const placeholderRegex = /^(TBD|Ganador |\d+[ºª]\s*Grupo)/i;
    tournamentData.matches.forEach(m => {
        [m.teamA, m.teamB].forEach(rawName => {
            const t = String(rawName || '').trim();
            if (!t || placeholderRegex.test(t) || t.includes('TBD')) return;
            if (!map.has(t)) {
                map.set(t, { name: t, category: m.category || '', group: m.group || 'A' });
            } else if (!map.get(t).group && m.group) {
                map.set(t, { name: t, category: m.category || map.get(t).category, group: m.group });
            }
        });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function getFavoriteTeamMeta() {
    if (isSpectatorMode()) return null;
    const fav = localStorage.getItem('somospadel_my_team');
    if (!fav) return null;
    const allTeams = getAllUniqueTeams();
    const exact = allTeams.find(t => t.name === fav);
    if (exact) return exact;
    const normFav = typeof normalizeText === 'function'
        ? normalizeText(fav)
        : String(fav).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const fuzzy = allTeams.find(t => {
        const normT = typeof normalizeText === 'function'
            ? normalizeText(t.name)
            : String(t.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        return normT === normFav;
    });
    if (fuzzy) {
        try { localStorage.setItem('somospadel_my_team', fuzzy.name); } catch (_) {}
        return fuzzy;
    }
    return null;
}
window.getFavoriteTeamMeta = getFavoriteTeamMeta;

let lastSyncedFavoriteTeam = null;

function syncTabsToFavoriteTeam(force = false) {
    const meta = getFavoriteTeamMeta();
    if (!meta || !meta.category) return;

    const changedTeam = lastSyncedFavoriteTeam !== meta.name;
    if (force || changedTeam || !activeStandingsCat) activeStandingsCat = meta.category;
    if (force || changedTeam || !activeMatchesCat) activeMatchesCat = meta.category;
    if (force || changedTeam || !activePlayoffCat) activePlayoffCat = meta.category;
    if (typeof window.syncStatsCategoryToTeam === 'function') {
        window.syncStatsCategoryToTeam(meta.category, force || changedTeam);
    }
    lastSyncedFavoriteTeam = meta.name;
}
window.syncTabsToFavoriteTeam = syncTabsToFavoriteTeam;

function refreshAllCategoryTabsUI() {
    renderCategoryTabs('standings-categories', activeStandingsCat, (cat) => {
        activeStandingsCat = cat;
        renderStandings();
    });
    renderCategoryTabs('matches-categories', activeMatchesCat, (cat) => {
        activeMatchesCat = cat;
        renderMatches();
    });
    renderCategoryTabs('playoffs-categories', activePlayoffCat, (cat) => {
        activePlayoffCat = cat;
        renderBrackets();
    });
}

function setMyFavoriteTeam(teamName) {
    if (!teamName) return;
    if (teamName === '__SPECTATOR__') {
        setSpectatorMode();
        return;
    }
    localStorage.removeItem(SPECTATOR_STORAGE_KEY);
    hubFinderExpanded = false;

    const allTeams = getAllUniqueTeams();
    // Resolver de forma tolerante (exacta, sin acentos o parcial) para que NUNCA falle el desplegable ni un enlace
    let resolvedName = teamName;
    if (!allTeams.some(t => t.name === teamName)) {
        const normTarget = normalizeText(teamName).trim();
        const matchObj = allTeams.find(t => normalizeText(t.name).trim() === normTarget)
            || allTeams.find(t => normalizeText(t.name).includes(normTarget));
        if (matchObj) resolvedName = matchObj.name;
    }

    localStorage.setItem('somospadel_my_team', resolvedName);
    syncTabsToFavoriteTeam(true);

    const filterBar = document.getElementById('schedule-filter-bar');
    if (filterBar) delete filterBar.dataset.initialized;

    const hubTab = document.getElementById('hub-tab');
    const myTeamBanner = document.getElementById('my-team-banner');
    if (myTeamBanner && hubTab && hubTab.style.display !== 'none') {
        myTeamBanner.style.display = 'none';
    }

    refreshAllCategoryTabsUI();
    renderMyTeamBanner();
    renderPlayerHub();
    renderStandings();
    renderMatches();
    renderSchedule(false);
    renderBrackets();
    renderTicker();
    try {
        if (typeof initStats === 'function' && document.getElementById('stats-tab')?.style.display !== 'none') {
            initStats();
        }
    } catch (_) {}
    showToast(`🎾 Pareja seleccionada: ${resolvedName}`, 'success', 2500);
}

function clearMyFavoriteTeam(openFinder = false) {
    localStorage.removeItem('somospadel_my_team');
    localStorage.removeItem(SPECTATOR_STORAGE_KEY);
    hubFinderExpanded = Boolean(openFinder);
    lastSyncedFavoriteTeam = null;
    scheduleOnlyMyTeam = false;

    const filterBar = document.getElementById('schedule-filter-bar');
    if (filterBar) delete filterBar.dataset.initialized;

    const hubTab = document.getElementById('hub-tab');
    const myTeamBanner = document.getElementById('my-team-banner');
    if (myTeamBanner && hubTab) {
        const isHubActive = hubTab.classList.contains('active-tab') && hubTab.style.display !== 'none';
        myTeamBanner.style.display = isHubActive ? 'none' : 'block';
    }

    refreshAllCategoryTabsUI();
    renderMyTeamBanner();
    renderPlayerHub();
    renderStandings();
    renderMatches();
    renderSchedule(false);
    renderBrackets();
    renderTicker();
    try {
        if (typeof initStats === 'function' && document.getElementById('stats-tab')?.style.display !== 'none') {
            initStats();
        }
    } catch (_) {}
}

// --- NUEVA SECCIÓN "MI TORNEO" (Centro de mando WOW del jugador) ---
function autoDetectTeamFromUrl() {
    try {
        const params = new URLSearchParams(window.location.search);
        const query = params.get('pareja') || params.get('jugador') || params.get('team');
        if (!query) return;
        const allTeams = getAllUniqueTeams();
        const norm = normalizeText(query);
        const found = allTeams.find(t => normalizeText(t.name) === norm)
            || allTeams.find(t => normalizeText(t.name).includes(norm));
        if (found) {
            localStorage.setItem('somospadel_my_team', found.name);
        }
    } catch (_) {}
}

function goToMyGroup(category) {
    if (category) activeStandingsCat = category;
    switchDashboardTab('standings');
}

function goToMyPlayoffs(category) {
    if (category) activePlayoffCat = category;
    switchDashboardTab('playoffs');
}

function shareMyTournamentLink(teamName) {
    const baseUrl = window.location.origin + window.location.pathname;
    const url = `${baseUrl}?pareja=${encodeURIComponent(teamName)}`;
    const text = `🎾 Sigue mis partidos en directo en el 5º OPEN SOMOSPÁDEL BCN (${teamName}):`;
    if (navigator.share) {
        navigator.share({ title: `Mi Torneo - ${teamName}`, text, url }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(`${text}\n${url}`)
            .then(() => showToast('Enlace de tu pareja copiado (compártelo con tu compi o familia)', 'success', 3500))
            .catch(() => prompt('Copia tu enlace directo:', url));
    } else {
        prompt('Copia tu enlace directo:', url);
    }
}

function filterHubTeams(query) {
    const listEl = document.getElementById('hub-team-results');
    if (!listEl) return;
    const allTeams = getAllUniqueTeams();
    const norm = normalizeText(query || '').trim();
    const filtered = norm
        ? allTeams.filter(t =>
            normalizeText(t.name).includes(norm) ||
            normalizeText(t.category).includes(norm) ||
            normalizeText(`grupo ${t.group}`).includes(norm)
        )
        : allTeams.slice(0, 8);

    if (!filtered.length) {
        listEl.innerHTML = '<div class="hub-empty-msg">No encontramos esa pareja. Prueba con otro nombre o entra en Modo Espectador.</div>';
        return;
    }

    listEl.innerHTML = filtered.slice(0, 14).map(t => {
        const parts = t.name.split('/').map(s => s.trim());
        const partnerHint = (norm && parts.length === 2)
            ? (normalizeText(parts[0]).includes(norm)
                ? `<span class="htp-partner">🤝 Juegas con <strong>${safeHtml(parts[1])}</strong></span>`
                : (normalizeText(parts[1]).includes(norm)
                    ? `<span class="htp-partner">🤝 Juegas con <strong>${safeHtml(parts[0])}</strong></span>`
                    : ''))
            : '';
        return `
            <button type="button" class="hub-team-pick-btn" data-pick-team="${safeHtml(t.name)}">
                <span class="htp-name">${safeHtml(t.name)}</span>
                ${partnerHint}
                <span class="htp-meta">${safeHtml(t.category)} · Grupo ${safeHtml(t.group)}</span>
            </button>
        `;
    }).join('');
}

function handleTeamSelectChange(selectEl) {
    if (!selectEl || !selectEl.value) return;
    setMyFavoriteTeam(selectEl.value);
}
window.handleTeamSelectChange = handleTeamSelectChange;

function renderPlayerHub() {
    const container = document.getElementById('player-hub-container');
    if (!container || !tournamentData || !Array.isArray(tournamentData.matches)) return;

    // No destruir el DOM si el usuario está interactuando con el selector o buscador de pareja en Inicio
    const activeEl = document.activeElement;
    if (activeEl && container.contains(activeEl) && (activeEl.id === 'hub-direct-team-select' || activeEl.id === 'hub-team-search')) {
        return;
    }

    autoDetectTeamFromUrl();

    const spectatorActive = isSpectatorMode();
    const fav = spectatorActive ? '' : localStorage.getItem('somospadel_my_team');
    const allTeams = getAllUniqueTeams();
    const hasFav = Boolean(fav && allTeams.some(t => t.name === fav));

    const allMatches = tournamentData.matches;
    const finishedCount = allMatches.filter(m => m.status === 'finished').length;
    const progressPct = allMatches.length ? Math.round((finishedCount / allMatches.length) * 100) : 0;
    const liveMatches = allMatches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play');
    const pendingAll = allMatches
        .filter(m => m.status === 'pending' && m.time && m.time !== 'TBD')
        .sort((a, b) => a.time.localeCompare(b.time));
    const nextTurnTime = pendingAll.length ? pendingAll[0].time : null;
    const nextTurnMatches = nextTurnTime ? pendingAll.filter(m => m.time === nextTurnTime) : [];

    let personalHtml = '';

    if (!hasFav) {
        const groupedHub = {};
        allTeams.forEach(t => {
            if (!groupedHub[t.category]) groupedHub[t.category] = [];
            groupedHub[t.category].push(t);
        });
        personalHtml = `
            <div class="hub-hero-welcome hub-hero-minimized ${hubFinderExpanded ? 'is-expanded' : ''}">
                <div class="hhm-bar">
                    <div class="hhm-title-group">
                        <span class="hhm-icon">${spectatorActive ? '👀' : '🎾'}</span>
                        <div>
                            <strong class="hhm-title">${spectatorActive ? 'Modo Espectador Activo' : 'Encuentra tu pareja'}</strong>
                            <span class="hhm-sub">${spectatorActive ? 'Viendo todos los partidos, pistas y cuadros en vivo' : 'Sigue tu pista, horario y clasificación o entra como espectador'}</span>
                        </div>
                    </div>
                    <div class="hhm-actions">
                        <button type="button" class="hhm-btn hhm-btn-primary" onclick="toggleHubPairFinder()">
                            <i class="fas ${hubFinderExpanded ? 'fa-chevron-up' : 'fa-user-friends'}"></i>
                            <span>${hubFinderExpanded ? 'Minimizar' : 'Elegir pareja'}</span>
                        </button>
                        ${!spectatorActive ? `
                        <button type="button" class="hhm-btn hhm-btn-spectator" onclick="setSpectatorMode()">
                            <i class="fas fa-eye"></i> <span>Espectador</span>
                        </button>` : ''}
                    </div>
                </div>

                ${hubFinderExpanded ? `
                <div class="hhm-drawer">
                    <div class="hhm-inputs-row">
                        <div class="hub-search-box hub-search-hero">
                            <i class="fas fa-search"></i>
                            <input type="text" id="hub-team-search" placeholder="Escribe tu nombre o apellido..." autocomplete="off" oninput="filterHubTeams(this.value)" onkeyup="filterHubTeams(this.value)">
                        </div>
                        <select id="hub-direct-team-select" class="my-team-select" aria-label="Selecciona tu pareja" onchange="handleTeamSelectChange(this)">
                            <option value="">-- Selecciona tu pareja (${allTeams.length}) --</option>
                            <option value="__SPECTATOR__">👀 Solo ver torneo (Modo Espectador)</option>
                            ${Object.entries(groupedHub).map(([cat, list]) => `
                                <optgroup label="🎾 ${safeHtml(cat)}">
                                    ${list.map(t => `<option value="${safeHtml(t.name)}">${safeHtml(t.name)} (Grupo ${safeHtml(t.group)})</option>`).join('')}
                                </optgroup>
                            `).join('')}
                        </select>
                    </div>
                    <div id="hub-team-results" class="hub-team-results">
                        ${allTeams.slice(0, 8).map(t => `
                            <button type="button" class="hub-team-pick-btn" data-pick-team="${safeHtml(t.name)}">
                                <span class="htp-name">${safeHtml(t.name)}</span>
                                <span class="htp-meta">${safeHtml(t.category)} · Grupo ${safeHtml(t.group)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    } else {
        const teamMeta = allTeams.find(t => t.name === fav);
        const pairParts = fav.split('/').map(s => s.trim());
        const myMatches = allMatches
            .filter(m => m.teamA === fav || m.teamB === fav)
            .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        const liveMatch = myMatches.find(m => m.status === 'live');
        const nextMatch = liveMatch || myMatches.find(m => m.status === 'pending');

        const standings = teamMeta ? getStandings(teamMeta.category, teamMeta.group) : [];
        const posIdx = standings.findIndex(s => s.name === fav);
        const myStats = posIdx !== -1 ? standings[posIdx] : null;
        const pos = posIdx + 1;

        const catGroupsCount = teamMeta
            ? new Set(allMatches.filter(m => m.category === teamMeta.category && (!m.stage || m.stage === 'group')).map(m => m.group)).size
            : 2;
        const qualSlots = catGroupsCount === 1 ? 4 : 2;

        const inPlayoffs = myMatches.some(m => m.stage && m.stage !== 'group');
        const myGroupMatches = myMatches.filter(m => !m.stage || m.stage === 'group');
        const myGroupPending = myGroupMatches.filter(m => m.status !== 'finished').length;
        const allGroupPending = allMatches.filter(m => m.category === teamMeta.category && m.group === teamMeta.group && (!m.stage || m.stage === 'group') && m.status !== 'finished').length;

        let qualBadge = '';
        let qualCalcText = '';
        if (inPlayoffs) {
            qualBadge = '<span class="hub-qual-pill qual-ok"><i class="fas fa-trophy"></i> ¡En Eliminatorias!</span>';
            qualCalcText = '🏆 ¡Ya estáis clasificados en el cuadro final de Eliminatorias!';
        } else if (pos > 0 && pos <= qualSlots) {
            qualBadge = '<span class="hub-qual-pill qual-ok"><i class="fas fa-check-circle"></i> En zona de clasificación</span>';
            if (allGroupPending === 0) {
                qualCalcText = `✅ ¡Clasificados matemáticamente como ${pos}º de grupo!`;
            } else if (myGroupPending > 0) {
                qualCalcText = `✅ Ahora mismo pasáis (${pos}º de grupo). Ganando el próximo partido aseguráis el pase${pos === 1 ? ' como 1º' : ''}.`;
            } else {
                qualCalcText = `✅ Habéis terminado vuestros grupos en ${pos}º lugar. A la espera de los últimos partidos del grupo.`;
            }
        } else if (myStats) {
            const cutoffTeam = standings[qualSlots - 1];
            const cutoffPts = cutoffTeam ? cutoffTeam.points : 0;
            const gap = Math.max(0, cutoffPts - myStats.points);
            qualBadge = `<span class="hub-qual-pill qual-warn"><i class="fas fa-bolt"></i> ${gap > 0 ? `A ${gap} pts del ${qualSlots}º` : `Empatados a puntos con el ${qualSlots}º`}</span>`;
            if (myGroupPending === 0 && allGroupPending === 0) {
                qualCalcText = `📊 Fase de grupos completada (${pos}º lugar). ¡Gracias por competir en el 5º Open SomosPádel BCN!`;
            } else if (myGroupPending > 0) {
                const diffNeeded = cutoffTeam ? Math.max(1, (cutoffTeam.diff - myStats.diff) + 1) : 1;
                qualCalcText = gap > 0
                    ? `⚡ Os quedan ${myGroupPending} partido(s): necesitáis ganar para recortar ${gap} pts al ${qualSlots}º.`
                    : `⚡ Empatados a puntos con el ${qualSlots}º: ganando y mejorando el diferencial (+${diffNeeded} juegos) entráis en clasificación.`;
            } else {
                qualCalcText = `📊 Sin partidos pendientes en grupo (${pos}º). Dependéis de los resultados restantes del grupo.`;
            }
        }

        // Bloque Hero MATCHDAY con detección automática de la pareja rival + scouting + probabilidad IA
        let heroMatchHtml = `
            <div class="hub-next-done-dark">
                <i class="fas fa-flag-checkered"></i>
                <div>
                    <strong>¡Has completado todos tus partidos programados!</strong>
                    <span>Consulta el cuadro de eliminatorias para ver los cruces finales.</span>
                </div>
            </div>
        `;

        if (nextMatch) {
            const rival = nextMatch.teamA === fav ? nextMatch.teamB : nextMatch.teamA;
            const isNowLive = nextMatch.status === 'live';
            let countdown = '';
            let isUrgentCountdown = false;
            if (!isNowLive && nextMatch.time && nextMatch.time.includes(':')) {
                const [nh, nm] = nextMatch.time.split(':').map(Number);
                const now = new Date();
                const diff = (nh * 60 + nm) - (now.getHours() * 60 + now.getMinutes());
                if (diff > 10 && diff <= 180) countdown = `Empiezas en ${diff} min`;
                else if (diff > 0 && diff <= 10) { countdown = `¡EN ${diff} MIN · A PISTA!`; isUrgentCountdown = true; }
                else if (diff <= 0 && diff >= -25) { countdown = '¡A PISTA YA!'; isUrgentCountdown = true; }
            }
            const stageLabel = nextMatch.stage && nextMatch.stage !== 'group'
                ? (nextMatch.matchName || nextMatch.stage.toUpperCase())
                : `Grupo ${nextMatch.group}`;

            // Scouting automático del rival (posición, puntos y dif en el grupo)
            const rivalPosIdx = standings.findIndex(s => s.name === rival);
            const rivalStats = rivalPosIdx !== -1 ? standings[rivalPosIdx] : null;
            const rivalScoutingHtml = rivalStats
                ? `<div class="hub-rival-scout"><i class="fas fa-crosshairs"></i> Rival detectado: <strong>${rivalPosIdx + 1}º</strong> en grupo · ${rivalStats.points} pts · ${rivalStats.won}V-${rivalStats.lost}D (${rivalStats.diff >= 0 ? '+' : ''}${rivalStats.diff} dif)</div>`
                : `<div class="hub-rival-scout"><i class="fas fa-crosshairs"></i> Rival confirmado para ${safeHtml(stageLabel)}</div>`;

            // Probabilidad IA de victoria (Elo si está disponible)
            let winProbHtml = '';
            try {
                if (typeof calculateTeamStats === 'function' && typeof window.calculateEloRatings === 'function') {
                    const elo = window.calculateEloRatings(calculateTeamStats(tournamentData));
                    const rA = elo[fav] || 1500;
                    const rB = elo[rival] || 1500;
                    const prob = Math.round((1 / (1 + Math.pow(10, (rB - rA) / 400))) * 100);
                    winProbHtml = `
                        <div class="hub-prob-wrap">
                            <div class="hub-prob-labels">
                                <span><i class="fas fa-chart-bar"></i> Balance del duelo</span>
                                <strong>${prob}% victoria · ${100 - prob}% rival</strong>
                            </div>
                            <div class="hub-prob-track"><div class="hub-prob-fill" style="width:${prob}%"></div></div>
                        </div>
                    `;
                }
            } catch (_) {}

            heroMatchHtml = `
                <div class="hub-matchday-box ${isNowLive ? 'is-live' : ''} ${isUrgentCountdown ? 'is-urgent' : ''}">
                    <div class="hub-next-top hub-next-top-compact">
                        <span class="hub-next-tag">${isNowLive ? '🔴 EN JUEGO' : '⚡ PRÓXIMO'} · ${safeHtml(stageLabel)}</span>
                        <div class="hub-court-strip-inline">
                            <span class="hcs-pill hcs-court-xl"><i class="fas fa-map-marker-alt"></i> ${safeHtml(nextMatch.court || 'Pista ?')}</span>
                            <span class="hcs-pill hcs-time-xl"><i class="fas fa-clock"></i> ${safeHtml(nextMatch.time || 'TBD')}</span>
                            ${isNowLive ? `<span class="hcs-pill hcs-live">${nextMatch.scoreA ?? 0}-${nextMatch.scoreB ?? 0}</span>` : ''}
                        </div>
                    </div>
                    ${countdown ? `<div class="hub-countdown-row"><span class="hub-countdown-pill ${isUrgentCountdown ? 'is-urgent' : ''}">${countdown}</span></div>` : ''}

                    <div class="hub-vs-stage">
                        <div class="hvs-team hvs-mine">
                            <span class="hvs-tag">TU PAREJA</span>
                            <strong>${safeHtml(fav)}</strong>
                        </div>
                        <div class="hvs-badge">VS</div>
                        <div class="hvs-team hvs-rival">
                            <span class="hvs-tag">RIVAL</span>
                            <strong>${safeHtml(rival)}</strong>
                        </div>
                    </div>

                    ${rivalScoutingHtml}
                    ${winProbHtml}

                    <div class="hub-matchday-actions">
                        <button type="button" class="hma-btn hma-wa" onclick="notifyMyPartnerWhatsApp(${nextMatch.id})">
                            <i class="fab fa-whatsapp"></i> Avisar pareja
                        </button>
                        <button type="button" class="hma-btn" onclick="openMatchDetailSheet(${nextMatch.id})">
                            <i class="fas fa-bolt"></i> Detalle
                        </button>
                        ${!isNowLive && nextMatch.time && nextMatch.time !== 'TBD' ? `
                        <button type="button" class="hma-btn hma-cal" onclick="downloadMatchCalendarReminder(${nextMatch.id})">
                            <i class="far fa-calendar-plus"></i> Calendario
                        </button>
                        ` : ''}
                        <button type="button" class="hma-btn hma-notif ${isPlayerAlertsEnabled() ? 'is-on' : ''}" onclick="togglePlayerLiveAlerts()">
                            <i class="fas ${isPlayerAlertsEnabled() ? 'fa-bell' : 'fa-bell-slash'}"></i> ${isPlayerAlertsEnabled() ? 'Avisos ON' : 'Avísame'}
                        </button>
                    </div>
                </div>
            `;
        }

        const timelineHtml = myMatches.map(m => {
            const rival = m.teamA === fav ? m.teamB : m.teamA;
            const myScore = m.teamA === fav ? m.scoreA : m.scoreB;
            const rivalScore = m.teamA === fav ? m.scoreB : m.scoreA;
            const isFin = m.status === 'finished';
            const isLive = m.status === 'live';
            const won = isFin && parseInt(myScore) > parseInt(rivalScore);
            const stageTxt = m.stage && m.stage !== 'group' ? (m.matchName || m.stage) : `G.${m.group}`;

            return `
                <div class="hub-tl-item ${isFin ? (won ? 'tl-win' : 'tl-loss') : (isLive ? 'tl-live' : 'tl-pending')}" onclick="openMatchDetailSheet(${m.id})" role="button" tabindex="0">
                    <div class="htl-time">
                        <strong>${safeHtml(m.time || '--:--')}</strong>
                    </div>
                    <div class="htl-info">
                        <div class="htl-stage" style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
                            <span>${safeHtml(stageTxt)}</span>
                            ${renderCourtPillHtml(m.court || 'Pista ?', '', true)}
                            <span>· ${isFin ? (won ? 'VICTORIA' : 'FINALIZADO') : (isLive ? 'EN JUEGO' : 'PENDIENTE')}</span>
                        </div>
                        <div class="htl-rival">vs ${safeHtml(rival)}</div>
                    </div>
                    <div class="htl-right">
                        ${isFin || isLive ? `<span class="htl-score">${myScore ?? 0} - ${rivalScore ?? 0}</span>` : `<span class="htl-pending-tag">Próx.</span>`}
                        ${isFin ? `<button type="button" class="htl-share-btn" onclick="event.stopPropagation(); shareMatchCard(${m.id})" title="Compartir Story 9:16" aria-label="Compartir resultado"><i class="fas fa-share-alt"></i></button>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        const hubMyCourts = [...new Set(myMatches.map(m => m.court).filter(c => c && c !== 'Pista ?' && c !== 'TBD'))];
        const hubActiveCourtPills = nextMatch && nextMatch.court
            ? renderCourtPillHtml(nextMatch.court)
            : hubMyCourts.map(c => renderCourtPillHtml(c)).join('');

        personalHtml = `
            <div class="hub-hero-active">
                <div class="hub-personal-header">
                    <div>
                        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.25rem;">
                            <div class="hub-cat-pill-dark" style="margin-bottom:0;">${safeHtml(teamMeta.category)} · GRUPO ${safeHtml(teamMeta.group)}</div>
                            ${hubActiveCourtPills}
                        </div>
                        <h2 class="hub-my-name-dark">${safeHtml(pairParts[0] || fav)}${pairParts[1] ? ` <span style="color:#ccff00;">&amp;</span> ${safeHtml(pairParts[1])}` : ''}</h2>
                    </div>
                    <div style="display:flex; gap:0.4rem;">
                        <button type="button" class="hub-ghost-btn" onclick="shareMyTournamentLink('${safeHtml(fav).replace(/'/g, "\\'")}')" title="Compartir mi torneo">
                            <i class="fas fa-share-alt"></i>
                        </button>
                        <button type="button" class="hub-ghost-btn" onclick="setSpectatorMode()" title="Ver como espectador">
                            <i class="fas fa-eye"></i> Espectador
                        </button>
                        <button type="button" class="hub-ghost-btn" onclick="clearMyFavoriteTeam(true)">
                            <i class="fas fa-exchange-alt"></i> Cambiar
                        </button>
                    </div>
                </div>

                ${heroMatchHtml}

                ${myStats ? `
                <div class="hub-status-row-dark">
                    <div class="hub-mini-stats-dark">
                        <div class="hms-item-d"><strong>${pos}º</strong><span>POS</span></div>
                        <div class="hms-item-d"><strong>${myStats.points}</strong><span>PTS</span></div>
                        <div class="hms-item-d"><strong>${myStats.won}/${myStats.played}</strong><span>PG</span></div>
                        <div class="hms-item-d"><strong style="color:${myStats.diff >= 0 ? '#16a34a' : '#dc2626'}">${myStats.diff > 0 ? '+' + myStats.diff : myStats.diff}</strong><span>DIF</span></div>
                    </div>
                    ${qualCalcText ? `<div class="hub-qual-calc">${qualCalcText}</div>` : (qualBadge ? `<div class="hub-status-actions">${qualBadge}</div>` : '')}
                </div>
                ` : ''}

                <div class="hub-guide-box hub-guide-compact">
                    <div class="hub-guide-grid">
                        <button type="button" class="hub-guide-btn is-primary" onclick="goToMyGroup('${safeHtml(teamMeta.category)}')">
                            <span class="hub-guide-btn-title"><i class="fas fa-list-ol"></i> Grupo ${safeHtml(teamMeta.group)}</span>
                        </button>
                        <button type="button" class="hub-guide-btn" onclick="switchDashboardTab('schedule')">
                            <span class="hub-guide-btn-title"><i class="fas fa-clock"></i> Horarios</span>
                        </button>
                        <button type="button" class="hub-guide-btn" onclick="goToMyPlayoffs('${safeHtml(teamMeta.category)}')">
                            <span class="hub-guide-btn-title"><i class="fas fa-trophy"></i> Cuadro</span>
                        </button>
                    </div>
                </div>
            </div>

            <div class="hub-card">
                <div class="hub-section-title"><i class="fas fa-route"></i> TU AGENDA DEL TORNEO</div>
                <div class="hub-timeline">${timelineHtml || '<div class="hub-empty-msg">Sin partidos asignados todavía.</div>'}</div>
            </div>
        `;
    }

    // Bloque global: Progreso del torneo + En Pistas Ahora + Próximo Turno del Club
    const liveHtml = liveMatches.length
        ? liveMatches.map(m => `
            <div class="hub-live-pill-card" onclick="navigateToMatch(${m.id})">
                <div class="hlp-top">
                    <span class="hlp-court"><i class="fas fa-circle" style="font-size:0.55rem;"></i> ${safeHtml(m.court)}</span>
                    <span class="hlp-cat">${safeHtml(m.category)}</span>
                </div>
                <div class="hlp-row"><span>${safeHtml(m.teamA)}</span><strong>${m.scoreA ?? 0}</strong></div>
                <div class="hlp-row"><span>${safeHtml(m.teamB)}</span><strong>${m.scoreB ?? 0}</strong></div>
            </div>
        `).join('')
        : '<div class="hub-empty-msg">No hay partidos en juego en este instante.</div>';

    const nextTurnHtml = nextTurnMatches.length
        ? nextTurnMatches.slice(0, 6).map(m => `
            <div class="hub-turn-row" onclick="navigateToMatch(${m.id})">
                <span class="htr-court">${safeHtml(m.court)}</span>
                <span class="htr-teams">${safeHtml(m.teamA)} <em>vs</em> ${safeHtml(m.teamB)}</span>
                <span class="htr-cat">${safeHtml(m.category)}</span>
            </div>
        `).join('')
        : '<div class="hub-empty-msg">Todos los turnos programados están completados.</div>';

    container.innerHTML = `
        <div class="hub-layout">
            <div class="hub-col-main">${personalHtml}</div>
            <div class="hub-col-side">
                <div class="hub-card hub-progress-card">
                    <div class="hpc-top">
                        <span><i class="fas fa-chart-line" style="color:#15803d;"></i> PROGRESO DEL TORNEO</span>
                        <strong>${progressPct}% (${finishedCount}/${allMatches.length})</strong>
                    </div>
                    <div class="hpc-bar"><div class="hpc-fill" style="width:${progressPct}%"></div></div>
                </div>
                <div id="dormilona-promo-slot"></div>
                <div class="hub-card">
                    <div class="hub-section-title"><span class="live-dot-inline"></span> EN PISTAS AHORA (${liveMatches.length})</div>
                    <div class="hub-live-grid">${liveHtml}</div>
                </div>
                <div class="hub-card">
                    <div class="hub-section-title"><i class="fas fa-clock"></i> PRÓXIMO TURNO DEL CLUB ${nextTurnTime ? `(${nextTurnTime})` : ''}</div>
                    <div class="hub-turn-list">${nextTurnHtml}</div>
                    <button type="button" class="hub-full-btn" onclick="switchDashboardTab('schedule')">
                        Ver programación completa <i class="fas fa-calendar-alt"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    const hubSel = container.querySelector('#hub-direct-team-select');
    if (hubSel) {
        const onHubPick = function () {
            if (this.value) setMyFavoriteTeam(this.value);
        };
        hubSel.addEventListener('change', onHubPick);
        hubSel.addEventListener('input', onHubPick);
    }
}

function renderMyTeamBanner() {
    const container = document.getElementById('my-team-banner');
    if (!container || !tournamentData) return;

    const hubTab = document.getElementById('hub-tab');
    if (hubTab && hubTab.classList.contains('active-tab') && hubTab.style.display !== 'none') {
        container.style.display = 'none';
    }

    const spectatorNow = isSpectatorMode();
    const fav = spectatorNow ? '' : localStorage.getItem('somospadel_my_team');
    const allTeams = getAllUniqueTeams();

    if (!fav || !allTeams.some(t => t.name === fav)) {
        const selectorSig = `${spectatorNow ? '1' : '0'}|${allTeams.map(t => t.name).join('|')}`;
        const existingSelect = container.querySelector('#my-team-select');
        if (existingSelect) {
            if (document.activeElement === existingSelect || container.dataset.selectorSig === selectorSig) {
                return;
            }
        }

        const groupedByCat = {};
        allTeams.forEach(t => {
            if (!groupedByCat[t.category]) groupedByCat[t.category] = [];
            groupedByCat[t.category].push(t);
        });

        container.dataset.selectorSig = selectorSig;
        container.innerHTML = `
            <div class="my-team-selector-bar is-compact-bar">
                <div class="mts-left">
                    <i class="fas ${spectatorNow ? 'fa-eye' : 'fa-user-friends'}"></i>
                    <span><strong>${spectatorNow ? 'MODO ESPECTADOR:' : 'TU PAREJA:'}</strong> ${spectatorNow ? 'Viendo todo el torneo' : 'Selecciona tu pareja o entra como espectador'}</span>
                </div>
                <div class="mts-right">
                    <select id="my-team-select" class="my-team-select" aria-label="Selecciona tu pareja" onchange="handleTeamSelectChange(this)">
                        <option value="">-- Selecciona tu pareja (${allTeams.length}) --</option>
                        <option value="__SPECTATOR__" ${spectatorNow ? 'selected' : ''}>👀 Modo Espectador (ver todo)</option>
                        ${Object.entries(groupedByCat).map(([cat, list]) => `
                            <optgroup label="🎾 ${safeHtml(cat)}">
                                ${list.map(t => `<option value="${safeHtml(t.name)}">${safeHtml(t.name)} (G.${safeHtml(t.group)})</option>`).join('')}
                            </optgroup>
                        `).join('')}
                    </select>
                    <button type="button" class="mts-quick-find-btn" onclick="openQuickPlayerSearch()" title="Buscar por nombre o pista">
                        <i class="fas fa-search"></i> <span>Buscar</span>
                    </button>
                    ${!spectatorNow ? `
                    <button type="button" class="mts-spectator-btn" onclick="setSpectatorMode()" title="Ver todo como espectador">
                        <i class="fas fa-eye"></i> <span>Espectador</span>
                    </button>` : ''}
                </div>
            </div>
        `;
        return;
    }

    const teamMeta = allTeams.find(t => t.name === fav);
    const myMatches = (tournamentData.matches || []).filter(m => m.teamA === fav || m.teamB === fav);
    const liveMatch = myMatches.find(m => m.status === 'live');
    const nextMatch = liveMatch || myMatches.find(m => m.status === 'pending');
    const myCourtsUnique = [...new Set(myMatches.map(m => m.court).filter(c => c && c !== 'TBD' && c !== 'Pista ?'))];
    const bannerCourtPillsHtml = nextMatch && nextMatch.court
        ? renderCourtPillHtml(nextMatch.court)
        : myCourtsUnique.map(c => renderCourtPillHtml(c)).join('');

    const standings = teamMeta ? getStandings(teamMeta.category, teamMeta.group) : [];
    const posIdx = standings.findIndex(s => s.name === fav);
    const myStats = posIdx !== -1 ? standings[posIdx] : null;

    let nextHtml = `<span class="mt-done"><i class="fas fa-check-circle"></i> Todos los partidos de fase completados</span>`;
    if (nextMatch) {
        const rival = nextMatch.teamA === fav ? nextMatch.teamB : nextMatch.teamA;
        let countdownTxt = '';
        if (nextMatch.status === 'pending' && nextMatch.time && nextMatch.time.includes(':')) {
            const [nh, nm] = nextMatch.time.split(':').map(Number);
            const now = new Date();
            const diffMins = (nh * 60 + nm) - (now.getHours() * 60 + now.getMinutes());
            if (diffMins > 0 && diffMins <= 180) {
                countdownTxt = ` · En ${diffMins} min`;
            } else if (diffMins <= 0 && diffMins >= -20) {
                countdownTxt = ' · ¡A pista ya!';
            }
        }
        const courtPillHtml = nextMatch.court ? renderCourtPillHtml(nextMatch.court) : '';
        const badge = nextMatch.status === 'live'
            ? `<span class="mt-live-pill">🔴 EN JUEGO (${nextMatch.scoreA ?? 0}-${nextMatch.scoreB ?? 0})</span> ${courtPillHtml}`
            : `${courtPillHtml} <span class="mt-time-pill"><i class="fas fa-clock"></i> ${safeHtml(nextMatch.time)}${countdownTxt}</span>`;
        nextHtml = `
            <div class="mt-next-match" onclick="navigateToMatch(${nextMatch.id})" title="Ver partido">
                ${badge}
                <span class="mt-rival">vs <strong>${safeHtml(rival)}</strong></span>
            </div>
        `;
    }

    const isExpanded = localStorage.getItem('somospadel_banner_expanded') === 'true';
    const compactStats = myStats ? `<span class="mta-mini-pill">${posIdx + 1}º · ${myStats.points} pts</span>` : '';

    delete container.dataset.selectorSig;
    container.classList.add('mta-sticky-host');
    container.innerHTML = `
        <div class="my-team-active-card ${isExpanded ? 'is-expanded' : 'is-collapsed'}">
            <div class="mta-compact-bar" onclick="toggleMyTeamBanner()" role="button" tabindex="0" aria-expanded="${isExpanded}">
                <div class="mta-compact-left">
                    <span class="mta-compact-star"><i class="fas fa-star"></i></span>
                    <span class="mta-compact-name">${safeHtml(fav)}</span>
                    ${compactStats}
                </div>
                <button type="button" class="mta-toggle-btn" onclick="event.stopPropagation(); toggleMyTeamBanner()" title="${isExpanded ? 'Minimizar' : 'Ampliar'}" aria-label="${isExpanded ? 'Minimizar' : 'Ampliar'}">
                    <span>${isExpanded ? 'Minimizar' : 'Ver'}</span>
                    <i class="fas fa-chevron-${isExpanded ? 'up' : 'down'}"></i>
                </button>
            </div>
            <div class="mta-expanded-body">
                <div class="mta-info">
                    <div class="mta-badge-row">
                        <span class="mta-badge"><i class="fas fa-star"></i> MI PAREJA · ${safeHtml(teamMeta.category)} · G.${safeHtml(teamMeta.group)}</span>
                        ${bannerCourtPillsHtml}
                    </div>
                    <div class="mta-name">${safeHtml(fav)}</div>
                </div>
                <div class="mta-next">
                    <div class="mta-label">${liveMatch ? 'AHORA MISMO' : 'PRÓXIMO PARTIDO'}</div>
                    ${nextHtml}
                </div>
                ${myStats ? `
                <div class="mta-stats">
                    <div class="mta-stat-box"><span class="v">${posIdx + 1}º</span><span class="l">POS</span></div>
                    <div class="mta-stat-box"><span class="v">${myStats.points}</span><span class="l">PTS</span></div>
                    <div class="mta-stat-box"><span class="v">${myStats.diff >= 0 ? '+' : ''}${myStats.diff}</span><span class="l">DIF</span></div>
                </div>` : ''}
                <div style="display:flex; gap:0.35rem; align-items:center;">
                    <button class="mta-clear-btn" onclick="setSpectatorMode()" title="Pasar a Modo Espectador">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="mta-clear-btn" onclick="clearMyFavoriteTeam(true)" title="Cambiar pareja">
                        <i class="fas fa-exchange-alt"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function toggleMyTeamBanner() {
    const current = localStorage.getItem('somospadel_banner_expanded') === 'true';
    localStorage.setItem('somospadel_banner_expanded', current ? 'false' : 'true');
    renderMyTeamBanner();
}
window.toggleMyTeamBanner = toggleMyTeamBanner;

function renderStandings() {
    const container = document.getElementById('groups-container');
    if (!container) return;
    container.innerHTML = '';

    const favMeta = getFavoriteTeamMeta();
    const favTeam = favMeta ? favMeta.name : (localStorage.getItem('somospadel_my_team') || '');
    const probs = getCachedPlayoffProbabilities();

    const searchTermRaw = document.getElementById('standings-search')?.value.trim();
    const searchTerm = normalizeText(searchTermRaw);
    let categoriesToRender = [];

    if (searchTerm && searchTerm.length > 0) {
        categoriesToRender = [...tournamentData.categories];
        if (favMeta && categoriesToRender.includes(favMeta.category)) {
            categoriesToRender = [
                favMeta.category,
                ...categoriesToRender.filter(c => c !== favMeta.category)
            ];
        }
        const tabs = document.getElementById('standings-categories');
        if (tabs) tabs.style.display = 'none';
    } else {
        const tabs = document.getElementById('standings-categories');
        if (tabs) tabs.style.display = 'flex';
        if (!activeStandingsCat && favMeta) activeStandingsCat = favMeta.category;
        if (activeStandingsCat) categoriesToRender = [activeStandingsCat];
    }

    categoriesToRender = [...new Set(categoriesToRender)];

    // Si el usuario está viendo otra categoría distinta a la de su pareja, ofrecer acceso directo a su grupo
    if (!searchTerm && favMeta && activeStandingsCat && activeStandingsCat !== favMeta.category) {
        const jumpBanner = document.createElement('div');
        jumpBanner.className = 'my-focus-jump-bar';
        jumpBanner.innerHTML = `
            <div class="mfj-left">
                <i class="fas fa-star"></i>
                <span>Estás viendo <strong>${safeHtml(activeStandingsCat)}</strong> · Tu pareja juega en <strong>${safeHtml(favMeta.category)} (Grupo ${safeHtml(favMeta.group)})</strong></span>
            </div>
            <button type="button" class="mfj-btn" onclick="goToMyGroup('${safeHtml(favMeta.category)}')">
                Ver mi clasificación <i class="fas fa-arrow-right"></i>
            </button>
        `;
        container.appendChild(jumpBanner);
    }

    let foundAny = false;

    categoriesToRender.forEach(cat => {
        const catMatches = tournamentData.matches.filter(m => m.category === cat);
        let catGroups = [...new Set(catMatches.filter(m => !m.stage || m.stage === 'group').map(m => m.group))].sort();

        // Priorizar en 1ª plana el grupo donde juega la pareja seleccionada
        if (favMeta && favMeta.category === cat && catGroups.includes(favMeta.group)) {
            catGroups = [
                favMeta.group,
                ...catGroups.filter(g => g !== favMeta.group)
            ];
        }

        catGroups.forEach(grp => {
            const standings = getStandings(cat, grp);

            if (searchTerm && searchTerm.length > 0) {
                const matchesTerm = standings.some(s => normalizeText(s.name).includes(searchTerm));
                if (!matchesTerm) return;
            }

            foundAny = true;
            const isMyGroup = Boolean(favMeta && favMeta.category === cat && favMeta.group === grp);
            const myRankIdx = isMyGroup ? standings.findIndex(s => s.name === favTeam) : -1;
            const grpCourts = sortCourtsList([...new Set(
                catMatches
                    .filter(m => (!m.stage || m.stage === 'group') && m.group === grp && m.court && m.court !== 'Pista ?')
                    .map(m => m.court)
            )]);
            const grpCourtsHtml = grpCourts.length > 0
                ? grpCourts.map(c => renderCourtPillHtml(c)).join('')
                : '';
            const section = document.createElement('div');
            section.className = `group-section ${isMyGroup ? 'is-my-group-section' : ''}`;

            const isSingleGroupSix = catGroups.length === 1 && standings.length === 6;
            const sixTeamRulesBtnHtml = isSingleGroupSix ? `
                <button type="button" class="six-team-rules-btn" data-six-rules-cat="${safeHtml(cat)}" onclick="window.openSixTeamRulesModal && window.openSixTeamRulesModal('${safeHtml(cat)}')">
                    <i class="fas fa-info-circle"></i> ¿Cómo funciona el Grupo de 6 y los Desempates?
                </button>
            ` : '';

            let html = `
                <div class="group-card-container ${isMyGroup ? 'is-my-group-card' : ''}">
                    ${isMyGroup ? `
                        <div class="my-priority-ribbon">
                            <span><i class="fas fa-star"></i> TU GRUPO EN 1ª PLANA · ${safeHtml(favTeam)}</span>
                            <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                                ${grpCourtsHtml}
                                ${myRankIdx !== -1 ? `<span class="mpr-pill">Posición actual: <strong>${myRankIdx + 1}º</strong> (${standings[myRankIdx].points} pts)</span>` : ''}
                            </div>
                        </div>
                    ` : ''}
                    <h3 class="category-header" style="border-bottom: 3px solid var(--brand-volt); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; width: 100%; color: #111; margin-bottom: 1rem; font-size: 1.4rem;">
                        <span style="display:inline-flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                            <span>${safeHtml(cat)} - GRUPO ${safeHtml(grp)}</span>
                            ${grpCourtsHtml}
                        </span>
                        <span style="display:inline-flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                            ${sixTeamRulesBtnHtml}
                            ${isMyGroup ? '<span class="my-group-tag"><i class="fas fa-user-check"></i> TU CLASIFICACIÓN</span>' : ''}
                        </span>
                    </h3>
                    <div class="table-container">
                        <table class="premium-table">
                            <thead>
                                <tr>
                                    <th>Equipo</th><th>PTS</th><th>PJ</th><th>PG</th><th>PP</th><th>DIF</th><th>GF:GC</th><th>PASE / CUADRO</th>
                                </tr>
                            </thead>
                            <tbody>
            `;

            const catReport = getCategoryQualificationReport(cat);
            const grpReport = catReport.groupReports[grp];
            const qualLimit = catReport.directQualLimit;
            const enrichedRows = grpReport ? grpReport.standings : standings;

            enrichedRows.forEach((team, index) => {
                const isMatch = searchTerm && normalizeText(team.name).includes(searchTerm);
                const isFav = favTeam && team.name === favTeam;
                const highlightClass = (isMatch || isFav) ? 'search-highlight' : '';
                const favRowClass = isFav ? 'is-my-team-row' : '';
                const rankClass = index < qualLimit
                    ? `rank-${index + 1} winner-highlight is-qualified-row`
                    : `rank-${index + 1} is-non-qualified-row`;
                const probVal = probs && probs[team.name] ? parseFloat(probs[team.name].qualificationProbability) : null;

                let qualBadgeHtml = '-';
                if (team.qualStatus === 'locked') {
                    qualBadgeHtml = `<span class="prob-pill prob-high" title="Pase matemático asegurado (${safeHtml(team.targetSlot || 'Cuadro final')})"><i class="fas fa-lock"></i> CLASIFICADO</span>`;
                } else if (team.qualStatus === 'provisional') {
                    const pctTxt = probVal !== null ? ` · ${Math.round(probVal)}%` : '';
                    qualBadgeHtml = `<span class="prob-pill prob-mid" title="En plaza de clasificación con los resultados actuales">⚡ En pase${pctTxt}</span>`;
                } else if (team.qualStatus === 'best3_candidate') {
                    qualBadgeHtml = `<span class="prob-pill prob-mid">🏅 Opción 3º</span>`;
                } else if (team.qualStatus === 'eliminated') {
                    qualBadgeHtml = `<span class="prob-pill prob-low" style="opacity:0.75;">Sin opciones</span>`;
                } else if (probVal !== null) {
                    qualBadgeHtml = `<span class="prob-pill ${probVal >= 70 ? 'prob-high' : (probVal >= 35 ? 'prob-mid' : 'prob-low')}">${Math.round(probVal)}%</span>`;
                } else {
                    qualBadgeHtml = `<span class="prob-pill" style="background:#f1f5f9; color:#475569;">Por jugar</span>`;
                }

                const livePill = team.liveMatch
                    ? ` <span class="std-live-mini-pill" title="Jugando ahora en ${safeHtml(team.liveMatch.court || 'pista')}">🔴 ${team.liveMatch.myScore}-${team.liveMatch.rivalScore}</span>`
                    : '';

                html += `
                    <tr class="${rankClass} ${highlightClass} ${favRowClass} pro-standings-row" data-pick-team="${safeHtml(team.name)}" title="Toca para fijar como tu pareja">
                        <td><strong>${index + 1}º</strong> · ${isFav ? '⭐ ' : ''}${safeHtml(team.name)}${livePill} ${isFav ? '<span class="tu-pareja-chip">TU PAREJA</span>' : ''}</td>
                        <td style="background: rgba(0,0,0,0.03); font-weight:900;">${team.points}</td>
                        <td>${team.played}</td>
                        <td>${team.won}</td>
                        <td>${team.lost}</td>
                        <td style="color: ${team.diff >= 0 ? '#16a34a' : '#dc2626'}; font-weight:900;">${team.diff > 0 ? '+' + team.diff : team.diff}</td>
                        <td style="font-size:0.82rem; color:#475569; font-weight:800;">${team.gf}:${team.ga}</td>
                        <td>${qualBadgeHtml}</td>
                    </tr>
                `;
            });

            const groupTies = grpReport ? grpReport.ties : [];
            const tieAuditBoxHtml = groupTies.length > 0 ? `
                <div class="group-tiebreak-live-box">
                    <div class="gtlb-title"><i class="fas fa-balance-scale"></i> Transparencia de Desempate Aplicado en Grupo ${safeHtml(grp)}</div>
                    <div class="gtlb-list">
                        ${groupTies.map(tr => tr.explanations.map(ex => `
                            <div class="gtlb-item ${tr.impactsCut ? 'is-critical' : ''}">
                                <span class="gtlb-step-badge">${safeHtml(ex.stepTitle)}</span>
                                <span class="gtlb-text">${safeHtml(ex.detail)}</span>
                            </div>
                        `).join('')).join('')}
                    </div>
                </div>
            ` : '';

            html += `</tbody></table></div>
                ${tieAuditBoxHtml}
                <div class="table-legend-footer">
                    <span style="display:inline-flex; align-items:center; gap:0.85rem; flex-wrap:wrap;">
                        <span><i class="fas fa-square" style="color:#16a34a;"></i> Clasificados al cuadro (Top ${qualLimit})</span>
                        <span><i class="fas fa-square" style="color:#ef4444;"></i> No clasificados</span>
                        <span style="opacity:0.8;">(${grpReport && grpReport.isClosed ? 'Grupo cerrado ✔' : `${grpReport ? grpReport.finishedMatches : 0}/${grpReport ? grpReport.totalMatches : 0} partidos jugados`})</span>
                    </span>
                    <span>Orden oficial: 1º PTS &gt; 2º Dif. Juegos &gt; 3º Enfrentamiento directo &gt; 4º Juegos a favor &gt; 5º Sorteo</span>
                </div>
            </div>`;
            section.innerHTML = html;
            const rulesBtn = section.querySelector('.six-team-rules-btn');
            if (rulesBtn) {
                rulesBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openSixTeamRulesModal(cat);
                });
            }
            container.appendChild(section);
        });
    });

    if (!foundAny) {
        container.innerHTML = '<div style="text-align:center; padding: 2rem; color: #888;">No se encontraron resultados.</div>';
    }
}

function openSixTeamRulesModal(categoryName) {
    let modal = document.getElementById('six-team-rules-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'six-team-rules-modal';
        modal.className = 'oa-modal-backdrop';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSixTeamRulesModal();
        });
        document.body.appendChild(modal);
    }

    const catLabel = safeHtml(categoryName || 'Grupo Único de 6 Parejas');
    modal.innerHTML = `
        <div class="oa-modal-card six-rules-modal-card">
            <div class="oa-modal-header">
                <div class="oa-modal-title-wrap">
                    <span class="six-rules-eyebrow"><i class="fas fa-balance-scale"></i> NORMATIVA DE GRUPO ÚNICO (6 PAREJAS)</span>
                    <h3>${catLabel} · Formato y Desempates</h3>
                </div>
                <button type="button" class="oa-modal-close" onclick="closeSixTeamRulesModal()" aria-label="Cerrar">&times;</button>
            </div>
            <div class="oa-modal-body six-rules-body">
                <div class="six-rules-highlight">
                    <div class="srh-item">
                        <span class="srh-badge">6 PAREJAS</span>
                        <p><strong>Liguilla de 3 rondas:</strong> Cada pareja juega <strong>3 partidos garantizados</strong> contra 3 rivales distintos del grupo único.</p>
                    </div>
                    <div class="srh-item">
                        <span class="srh-badge is-green">TOP 4 A SEMIS</span>
                        <p><strong>Clasificación directa:</strong> Pasan a Semifinales las <strong>4 primeras</strong> parejas de la tabla general: <strong>1º vs 4º</strong> (Semi 1) y <strong>2º vs 3º</strong> (Semi 2).</p>
                    </div>
                </div>

                <h4 class="six-rules-subtitle"><i class="fas fa-list-ol"></i> Orden estricto de criterios de desempate</h4>
                <ol class="six-rules-steps">
                    <li>
                        <strong>1º · Puntos totales (PTS):</strong>
                        <span>Victoria = <strong>3 pts</strong> · Empate = <strong>1 pt</strong> · Derrota = <strong>0 pts</strong>. Si suena la bocina con empate a juegos, el tanto del juego en curso decide al ganador (+3 pts).</span>
                    </li>
                    <li>
                        <strong>2º · Diferencia de Juegos General (DIF = GF − GC):</strong>
                        <span>Balance total de juegos ganados menos perdidos en los 3 partidos del grupo.</span>
                    </li>
                    <li>
                        <strong>3º · Enfrentamiento Directo / Mini-tabla (solo si es completo):</strong>
                        <span>Si empatan 2 parejas y <strong>jugaron entre sí</strong>, pasa la ganadora de su duelo directo. Si empatan 3 o más parejas, la mini-tabla solo se aplica si <strong>todas las empatadas se han enfrentado entre sí</strong>.</span>
                    </li>
                    <li>
                        <strong>4º · Mayor nº de Juegos a Favor (GF):</strong>
                        <span>Si las parejas empatadas <strong>no se enfrentaron entre sí</strong> (o no jugaron todas contra todas en un empate múltiple), o si persiste la igualdad, decide quien haya ganado más juegos totales.</span>
                    </li>
                    <li>
                        <strong>5º · Sorteo Técnico de Organización:</strong>
                        <span>Únicamente si al finalizar el grupo persiste empate absoluto en los 4 criterios anteriores.</span>
                    </li>
                </ol>

                <div class="six-rules-fairplay-note">
                    <i class="fas fa-shield-alt"></i>
                    <div>
                        <strong>¿Por qué el 3º criterio exige enfrentamiento completo?</strong>
                        <p>En un grupo de 6 parejas a 3 rondas cada pareja juega contra 3 de los 5 rivales posibles. Si en un triple empate solo dos parejas jugaron entre sí y la tercera no, aplicar una mini-tabla parcial perjudicaría injustamente a quien perdió ese duelo frente a quien no lo jugó. Por eso, cuando el enfrentamiento directo no es completo, el sistema salta automáticamente al <strong>4º criterio (Juegos a Favor)</strong> garantizando 100% de igualdad deportiva.</p>
                    </div>
                </div>
            </div>
            <div class="six-rules-footer">
                <button type="button" class="six-rules-close-btn" onclick="closeSixTeamRulesModal()">Entendido</button>
            </div>
        </div>
    `;

    modal.classList.add('is-open');
    modal.style.display = 'flex';
    modal.style.zIndex = '2147483647';
    document.body.style.overflow = 'hidden';
}

function closeSixTeamRulesModal() {
    const modal = document.getElementById('six-team-rules-modal');
    if (modal) {
        modal.classList.remove('is-open');
        modal.style.display = 'none';
    }
    document.body.style.overflow = '';
}
window.openSixTeamRulesModal = openSixTeamRulesModal;
window.closeSixTeamRulesModal = closeSixTeamRulesModal;

function buildMatchCardElement(match, favTeam, isPrioritySection = false) {
    const isFinished = match.status === 'finished';
    const isLive = match.status === 'live';
    const card = document.createElement('div');
    const timeClass = getTimeClass(match.time);
    const catSlug = typeof getCategoryClass === 'function' ? getCategoryClass(match.category) : 'default';
    const isMyMatch = Boolean(favTeam && (match.teamA === favTeam || match.teamB === favTeam));
    const isPlayoff = Boolean(match.stage && match.stage !== 'group');
    const stageLabel = isPlayoff ? (match.matchName || match.stage.toUpperCase()) : `G.${match.group}`;

    card.className = `match-card mc-cat-${catSlug} ${timeClass} ${isMyMatch ? 'is-my-match-card' : ''} ${isPrioritySection ? 'is-priority-hero-card' : ''}`;
    card.setAttribute('data-match-id', match.id);
    card.onclick = (e) => {
        if (e.target.closest('button')) return;
        openMatchDetailSheet(match.id);
    };
    card.style.cursor = 'pointer';

    const winA = isFinished && (parseInt(match.scoreA) > parseInt(match.scoreB) || (parseInt(match.scoreA) === parseInt(match.scoreB) && match.tiebreakWinner === 'A'));
    const winB = isFinished && (parseInt(match.scoreB) > parseInt(match.scoreA) || (parseInt(match.scoreA) === parseInt(match.scoreB) && match.tiebreakWinner === 'B'));
    const isTeamAFav = favTeam && match.teamA === favTeam;
    const isTeamBFav = favTeam && match.teamB === favTeam;

    let myOutcomeBadge = '';
    if (isMyMatch) {
        if (isLive) {
            myOutcomeBadge = '<span class="mc-my-pill mc-my-live"><span class="live-dot"></span> JUGANDO AHORA</span>';
        } else if (isFinished) {
            const iWon = (isTeamAFav && winA) || (isTeamBFav && winB);
            myOutcomeBadge = iWon
                ? '<span class="mc-my-pill mc-my-win"><i class="fas fa-trophy"></i> VICTORIA</span>'
                : '<span class="mc-my-pill mc-my-fin"><i class="fas fa-check"></i> JUGADO</span>';
        } else {
            myOutcomeBadge = '<span class="mc-my-pill mc-my-next"><i class="fas fa-star"></i> TU PARTIDO</span>';
        }
    }

    card.innerHTML = `
        <div class="card-header">
            <span class="mc-header-left">
                <span>${safeHtml(match.category)} · ${safeHtml(stageLabel)}</span>
                ${renderCourtPillHtml(match.court || 'Pista ?')}
            </span>
            <span class="court-badge"><i class="far fa-clock"></i> ${safeHtml(formatMatchTimeRange(match.time))}</span>
        </div>
        ${isMyMatch ? `<div class="mc-my-subbar"><div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">${myOutcomeBadge}${renderCourtPillHtml(match.court || 'Pista ?', '', true)}</div><span class="mc-my-rival-hint">${isTeamAFav ? 'Rival: ' + safeHtml(match.teamB) : 'Rival: ' + safeHtml(match.teamA)}</span></div>` : ''}
        <div class="card-body">
            <div class="team-row ${winA ? 'winner' : ''} ${isTeamAFav ? 'is-my-team-line' : ''}">
                <span class="team-name">${isTeamAFav ? '⭐ ' : ''}${safeHtml(match.teamA)}</span>
                <span class="team-score">${match.scoreA ?? '-'}</span>
            </div>
            <!-- AI PROBABILITY BAR (Silicon Valley Polish) -->
            ${getAIBarHTML(match)}
            
            <div class="team-row ${winB ? 'winner' : ''} ${isTeamBFav ? 'is-my-team-line' : ''}">
                <span class="team-name">${isTeamBFav ? '⭐ ' : ''}${safeHtml(match.teamB)}</span>
                <span class="team-score">${match.scoreB ?? '-'}</span>
            </div>
        </div>
        <div class="card-footer">
            <span class="status-pill ${isLive ? 'status-live' : (isFinished ? 'status-finished' : 'status-pending')}">
                ${isLive ? 'EN JUEGO' : (isFinished ? 'FINALIZADO' : 'PENDIENTE')}
            </span>
            ${isFinished ? `<button class="share-match-btn" onclick="shareMatchCard(${match.id})" title="Compartir marcador"><i class="fas fa-share-alt"></i> Compartir</button>` : ''}
            ${isLive ? `<span class="live-comment pulse-text">${generateCommentary(match)}</span>` : ''}
        </div>
    `;
    return card;
}

function renderMatches() {
    const container = document.getElementById('matches-container');
    if (!container) return;
    container.innerHTML = '';

    const favMeta = getFavoriteTeamMeta();
    const favTeam = favMeta ? favMeta.name : (localStorage.getItem('somospadel_my_team') || '');
    if (!activeMatchesCat && favMeta) activeMatchesCat = favMeta.category;
    const cat = activeMatchesCat;

    const searchEl = document.getElementById('matches-search');
    const searchTerm = searchEl ? searchEl.value.toLowerCase().trim() : '';

    if (!cat && !searchTerm) return;

    const sortMatchesByStatusAndTime = (a, b) => {
        const orderStatus = (m) => m.status === 'live' ? 0 : (m.status === 'pending' ? 1 : 2);
        const diffSt = orderStatus(a) - orderStatus(b);
        if (diffSt !== 0) return diffSt;
        return (a.time || '99:99').localeCompare(b.time || '99:99') || (a.court || '').localeCompare(b.court || '');
    };

    if (searchTerm) {
        // GLOBAL SEARCH: Search all matches, ignore category, include playoffs if matches found
        const tabs = document.getElementById('matches-categories');
        if (tabs) tabs.style.display = 'none';
        container.classList.remove('matches-has-sections');

        const normTerm = normalizeText(searchTerm);
        const visibleMatches = tournamentData.matches.filter(m =>
            normalizeText(m.teamA).includes(normTerm) ||
            normalizeText(m.teamB).includes(normTerm) ||
            normalizeText(m.group).includes(normTerm) ||
            normalizeText(m.category).includes(normTerm)
        );

        // Priorizar siempre primero los partidos donde juega la pareja seleccionada
        visibleMatches.sort((a, b) => {
            const aMine = favTeam && (a.teamA === favTeam || a.teamB === favTeam) ? 0 : 1;
            const bMine = favTeam && (b.teamA === favTeam || b.teamB === favTeam) ? 0 : 1;
            if (aMine !== bMine) return aMine - bMine;
            return (a.time || '99:99').localeCompare(b.time || '99:99') || (a.court || '').localeCompare(b.court || '');
        });

        if (visibleMatches.length === 0) {
            container.innerHTML = '<div style="grid-column: 1 / -1; text-align:center; padding: 2rem; color: #64748b; font-weight: 700;">No se encontraron partidos para esa búsqueda.</div>';
            return;
        }

        visibleMatches.forEach(match => {
            container.appendChild(buildMatchCardElement(match, favTeam, false));
        });
        return;
    }

    // VISTA ESTÁNDAR: Mostrar pestañas de categoría, pero SIEMPRE destacar en 1ª plana todos los partidos de la pareja seleccionada
    const tabs = document.getElementById('matches-categories');
    if (tabs) tabs.style.display = 'flex';

    // 1. TODOS los partidos donde juega la pareja seleccionada (fase de grupos + eliminatorias si ya está clasificada)
    const myAllMatches = favTeam
        ? tournamentData.matches
            .filter(m => m.teamA === favTeam || m.teamB === favTeam)
            .sort(sortMatchesByStatusAndTime)
        : [];

    // 2. Resto de partidos de la categoría activa (sin duplicar los de la pareja si estamos en su misma categoría)
    const myMatchIds = new Set(myAllMatches.map(m => m.id));
    const categoryMatches = tournamentData.matches
        .filter(m => m.category === cat && (!m.stage || m.stage === 'group') && !myMatchIds.has(m.id))
        .sort((a, b) => {
            // Si estamos en la categoría de la pareja, priorizar primero los otros partidos de SU MISMO GRUPO (rivales directos)
            if (favMeta && favMeta.category === cat) {
                const aSameGrp = a.group === favMeta.group ? 0 : 1;
                const bSameGrp = b.group === favMeta.group ? 0 : 1;
                if (aSameGrp !== bSameGrp) return aSameGrp - bSameGrp;
            }
            return (a.time || '99:99').localeCompare(b.time || '99:99') || (a.court || '').localeCompare(b.court || '');
        });

    if (myAllMatches.length > 0) {
        container.classList.add('matches-has-sections');

        // BLOQUE 1ª PLANA: TUS PARTIDOS
        const mySection = document.createElement('div');
        mySection.className = 'my-matches-spotlight-section';
        const liveNowCount = myAllMatches.filter(m => m.status === 'live').length;
        const pendingMyCount = myAllMatches.filter(m => m.status === 'pending').length;
        const finishedMyCount = myAllMatches.filter(m => m.status === 'finished').length;
        const nextMyMatchObj = myAllMatches.find(m => m.status === 'live') || myAllMatches.find(m => m.status === 'pending');
        const allMyCourts = sortCourtsList([...new Set(myAllMatches.map(m => m.court).filter(c => c && c !== 'Pista ?'))]);
        const heroCourtChip = nextMyMatchObj && nextMyMatchObj.court
            ? renderCourtPillHtml(`${nextMyMatchObj.court} (${nextMyMatchObj.time})`, 'PRÓXIMA:')
            : (allMyCourts.length ? allMyCourts.map(c => renderCourtPillHtml(c)).join('') : '');

        mySection.innerHTML = `
            <div class="mms-header">
                <div class="mms-title-wrap">
                    <span class="mms-eyebrow"><i class="fas fa-star"></i> EN 1ª PLANA · TUS PARTIDOS</span>
                    <h3 class="mms-title">
                        <span>${safeHtml(favTeam)}</span>
                        <span class="mms-cat-chip">${safeHtml(favMeta ? `${favMeta.category} · Grupo ${favMeta.group}` : '')}</span>
                        ${heroCourtChip}
                    </h3>
                </div>
                <div class="mms-counters">
                    ${liveNowCount > 0 ? `<span class="mms-stat is-live"><span class="live-dot"></span> ${liveNowCount} en juego</span>` : ''}
                    <span class="mms-stat">${pendingMyCount} pend.</span>
                    <span class="mms-stat">${finishedMyCount} jugados</span>
                </div>
            </div>
            <div class="matches-grid mms-grid"></div>
        `;
        const myGrid = mySection.querySelector('.mms-grid');
        myAllMatches.forEach(match => {
            myGrid.appendChild(buildMatchCardElement(match, favTeam, true));
        });
        container.appendChild(mySection);

        // BLOQUE SECUNDARIO: RESTO DE PARTIDOS DE LA CATEGORÍA SELECCIONADA (con filtro por Grupo y Hora)
        if (categoryMatches.length > 0) {
            const availGroups = [...new Set(categoryMatches.map(m => m.group).filter(Boolean))].sort();
            const availTimes = [...new Set(categoryMatches.map(m => m.time).filter(Boolean))].sort((a, b) => {
                if (a === 'TBD') return 1;
                if (b === 'TBD') return -1;
                return a.localeCompare(b);
            });
            if (activeMatchesGroup !== 'ALL' && !availGroups.includes(activeMatchesGroup)) activeMatchesGroup = 'ALL';
            if (activeMatchesTime !== 'ALL' && !availTimes.includes(activeMatchesTime)) activeMatchesTime = 'ALL';

            let filteredCatMatches = categoryMatches;
            if (activeMatchesGroup !== 'ALL') filteredCatMatches = filteredCatMatches.filter(m => m.group === activeMatchesGroup);
            if (activeMatchesTime !== 'ALL') filteredCatMatches = filteredCatMatches.filter(m => m.time === activeMatchesTime);

            let filterBarHtml = '';
            if (availGroups.length > 1 || availTimes.length > 1) {
                let fHtml = '';
                if (availGroups.length > 1) {
                    fHtml += `<div class="msb-group"><span class="msb-label"><i class="fas fa-layer-group"></i> Grupo:</span>`;
                    fHtml += `<button type="button" class="msb-chip ${activeMatchesGroup === 'ALL' ? 'active' : ''}" onclick="setPublicMatchesGroup('ALL')">Todos</button>`;
                    availGroups.forEach(g => {
                        fHtml += `<button type="button" class="msb-chip ${activeMatchesGroup === g ? 'active' : ''}" onclick="setPublicMatchesGroup('${safeHtml(g)}')">Grupo ${safeHtml(g)}</button>`;
                    });
                    fHtml += `</div>`;
                }
                if (availTimes.length > 1) {
                    fHtml += `<div class="msb-group"><span class="msb-label"><i class="far fa-clock"></i> Hora:</span>`;
                    fHtml += `<button type="button" class="msb-chip ${activeMatchesTime === 'ALL' ? 'active' : ''}" onclick="setPublicMatchesTime('ALL')">Todas</button>`;
                    availTimes.forEach(t => {
                        fHtml += `<button type="button" class="msb-chip ${activeMatchesTime === t ? 'active' : ''}" onclick="setPublicMatchesTime('${safeHtml(t)}')">${safeHtml(formatMatchTimeRange(t))}</button>`;
                    });
                    fHtml += `</div>`;
                }
                filterBarHtml = `<div class="matches-subfilter-bar" style="margin-bottom:0.85rem;">${fHtml}</div>`;
            }

            const otherSection = document.createElement('div');
            otherSection.className = 'other-matches-section';
            const isSameCat = favMeta && favMeta.category === cat;
            otherSection.innerHTML = `
                <div class="oms-header">
                    <h4><i class="fas fa-users"></i> ${isSameCat ? `Resto de partidos de ${safeHtml(cat)} (tu grupo primero)` : `Partidos de ${safeHtml(cat)}`}</h4>
                    <span>${filteredCatMatches.length} partidos</span>
                </div>
                ${filterBarHtml}
                <div class="matches-grid oms-grid"></div>
            `;
            const otherGrid = otherSection.querySelector('.oms-grid');
            if (filteredCatMatches.length === 0) {
                otherGrid.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding: 1.5rem; color: #475569; font-weight: 800;">No hay partidos en este grupo y horario. <button type="button" class="msb-chip active" style="margin-left:0.5rem;" onclick="setPublicMatchesGroup('ALL'); setPublicMatchesTime('ALL');">Ver todos</button></div>`;
            } else {
                filteredCatMatches.forEach(match => {
                    otherGrid.appendChild(buildMatchCardElement(match, favTeam, false));
                });
            }
            container.appendChild(otherSection);
        }
    } else {
        container.classList.remove('matches-has-sections');
        let stdMatches = tournamentData.matches
            .filter(m => m.category === cat && (!m.stage || m.stage === 'group'))
            .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || (a.court || '').localeCompare(b.court || ''));

        const availGroups = [...new Set(stdMatches.map(m => m.group).filter(Boolean))].sort();
        const availTimes = [...new Set(stdMatches.map(m => m.time).filter(Boolean))].sort((a, b) => {
            if (a === 'TBD') return 1;
            if (b === 'TBD') return -1;
            return a.localeCompare(b);
        });
        if (activeMatchesGroup !== 'ALL' && !availGroups.includes(activeMatchesGroup)) activeMatchesGroup = 'ALL';
        if (activeMatchesTime !== 'ALL' && !availTimes.includes(activeMatchesTime)) activeMatchesTime = 'ALL';

        if (availGroups.length > 1 || availTimes.length > 1) {
            const filterRow = document.createElement('div');
            filterRow.className = 'matches-subfilter-bar';
            filterRow.style.gridColumn = '1 / -1';
            let fHtml = '';
            if (availGroups.length > 1) {
                fHtml += `<div class="msb-group"><span class="msb-label"><i class="fas fa-layer-group"></i> Grupo:</span>`;
                fHtml += `<button type="button" class="msb-chip ${activeMatchesGroup === 'ALL' ? 'active' : ''}" onclick="setPublicMatchesGroup('ALL')">Todos</button>`;
                availGroups.forEach(g => {
                    fHtml += `<button type="button" class="msb-chip ${activeMatchesGroup === g ? 'active' : ''}" onclick="setPublicMatchesGroup('${safeHtml(g)}')">Grupo ${safeHtml(g)}</button>`;
                });
                fHtml += `</div>`;
            }
            if (availTimes.length > 1) {
                fHtml += `<div class="msb-group"><span class="msb-label"><i class="far fa-clock"></i> Hora:</span>`;
                fHtml += `<button type="button" class="msb-chip ${activeMatchesTime === 'ALL' ? 'active' : ''}" onclick="setPublicMatchesTime('ALL')">Todas</button>`;
                availTimes.forEach(t => {
                    fHtml += `<button type="button" class="msb-chip ${activeMatchesTime === t ? 'active' : ''}" onclick="setPublicMatchesTime('${safeHtml(t)}')">${safeHtml(formatMatchTimeRange(t))}</button>`;
                });
                fHtml += `</div>`;
            }
            filterRow.innerHTML = fHtml;
            container.appendChild(filterRow);
        }

        if (activeMatchesGroup !== 'ALL') stdMatches = stdMatches.filter(m => m.group === activeMatchesGroup);
        if (activeMatchesTime !== 'ALL') stdMatches = stdMatches.filter(m => m.time === activeMatchesTime);

        if (stdMatches.length === 0) {
            const emptyMsg = document.createElement('div');
            emptyMsg.style.cssText = 'grid-column: 1 / -1; text-align:center; padding: 1.8rem; color: #475569; font-weight: 800;';
            emptyMsg.innerHTML = `No hay partidos en este grupo y horario. <button type="button" class="msb-chip active" style="margin-left:0.5rem;" onclick="setPublicMatchesGroup('ALL'); setPublicMatchesTime('ALL');">Ver todos</button>`;
            container.appendChild(emptyMsg);
        } else {
            stdMatches.forEach(match => {
                container.appendChild(buildMatchCardElement(match, favTeam, false));
            });
        }
    }
}

// --- SIICON VALLEY ENHANCEMENTS ---

function getAIBarHTML(match) {
    if (match.status === 'finished' || match.teamA.includes('TBD') || match.teamB.includes('TBD')) return '';
    return generateAIPrediction(match);
}

function generateAIPrediction(match) {
    if (match.status === 'finished') return '';

    // Calculate probabilities with "Silicon Valley" logic
    const pA = getTeamPoints(match.category, match.group, match.teamA);
    const pB = getTeamPoints(match.category, match.group, match.teamB);

    // Momentum factor: finished matches recently
    let momentumA = 1;
    let momentumB = 1;

    // Simplistic momentum
    if (match.status === 'live') {
        if (match.scoreA > match.scoreB) momentumA = 1.2;
        if (match.scoreB > match.scoreA) momentumB = 1.2;
    }

    let probA = 50;
    const totalScore = (pA * momentumA) + (pB * momentumB);
    if (totalScore > 0) {
        probA = ((pA * momentumA) / totalScore) * 100;
        // Dampen extremes but allow more variance for SV feel
        probA = Math.max(15, Math.min(85, probA));
    }

    const colorA = probA > 52 ? 'var(--brand-volt)' : (probA < 48 ? '#ef4444' : '#555');

    // Add a pulsing effect to the brain icon if it's a "Hot Match"
    const isHotMatch = Math.abs(probA - 50) < 5 || match.status === 'live';
    const brainClass = isHotMatch ? 'fa-brain pulsing-brain' : 'fa-brain';

    return `
        <div class="ai-pred-bar-container" title="Pronóstico SomosPadel: ${probA.toFixed(0)}% para ${safeHtml(match.teamA)}">
            <div class="ai-prob-fill" style="width: ${probA}%; background: ${colorA}; color: ${colorA}"></div>
            <div class="ai-prob-icon"><i class="fas ${brainClass}"></i></div>
        </div>
    `;
}

function getTeamPoints(cat, group, teamName) {
    if (!tournamentData) return 0;
    // Look into baked standings logic? Or just quick iterate
    // This is expensive, but okay for 100 matches.
    // Better: use the standings cache if available.
    // We'll simplisticly return 5 (avg) + Random for visual demo if 0, 
    // BUT user asked for "Genius" level, so let's try to find real points.

    const catMatches = tournamentData.matches.filter(m => m.category === cat && m.group === group && m.status === 'finished');
    let points = 10; // Base Elo-like
    catMatches.forEach(m => {
        if (m.teamA === teamName) {
            points += (m.scoreA > m.scoreB ? 3 : (m.scoreA == m.scoreB ? 1 : 0));
        } else if (m.teamB === teamName) {
            points += (m.scoreB > m.scoreA ? 3 : (m.scoreB == m.scoreA ? 1 : 0));
        }
    });
    return points;
}

function generateCommentary(match) {
    const diff = Math.abs((match.scoreA || 0) - (match.scoreB || 0));
    const total = (match.scoreA || 0) + (match.scoreB || 0);

    // Bank of phrases
    const phrases = [
        "¡Duelo de alta tensión!",
        "La grada está vibrando...",
        "¡Intercambio de golpes brutal!",
        "Puro espectáculo en pista.",
        "Nadie regala nada aquí."
    ];

    if (diff > 4) return "¡Dominio total en la pista!";
    if (diff === 0 && total > 0) return "¡Empate técnico, qué nervios!";
    if (total === 0) return "Calentando motores...";

    // Hash based on ID + total score to keep it stable but changing on score update
    const idx = (match.id + total) % phrases.length;
    return phrases[idx];
}

// --- ADMIN LOGIC ---

function initAdmin() {

    const list = document.getElementById('admin-matches-grid') || document.getElementById('admin-matches-list');
    if (!list) return;

    if (!activeAdminCat && tournamentData.categories.length > 0) activeAdminCat = tournamentData.categories[0];
    if (!activeAdminPhase) activeAdminPhase = 'group';

    // Phase Nav, Status Filter & Search Container (crear una sola vez para no perder foco ni cerrar el teclado en móvil)
    let phaseNav = document.getElementById('admin-phase-nav');
    if (!phaseNav) {
        phaseNav = document.createElement('div');
        phaseNav.id = 'admin-phase-nav';
        phaseNav.className = 'admin-phase-nav';
        const subNav = document.getElementById('admin-categories');
        if (subNav) subNav.parentNode.insertBefore(phaseNav, subNav);

        const leftGroup = document.createElement('div');
        leftGroup.className = 'admin-filter-group';

        const phases = [{ id: 'group', label: 'Fase de Grupos' }, { id: 'playoff', label: 'Eliminatorias' }];
        phases.forEach(p => {
            const btn = document.createElement('button');
            btn.dataset.phaseBtn = p.id;
            btn.className = 'admin-pill-btn';
            btn.textContent = p.label;
            btn.onclick = () => setAdminPhase(p.id);
            leftGroup.appendChild(btn);
        });
        phaseNav.appendChild(leftGroup);

        const searchWrapper = document.createElement('div');
        searchWrapper.className = 'admin-search-container';
        searchWrapper.innerHTML = `
            <i class="fas fa-search admin-search-icon"></i>
            <input type="text" id="adminSearch" class="admin-search"
                   placeholder="Buscar jugador, pista o grupo..."
                   oninput="initAdmin()">
        `;
        phaseNav.appendChild(searchWrapper);

        const rightGroup = document.createElement('div');
        rightGroup.className = 'admin-filter-group admin-status-filters';
        const statuses = [
            { id: 'all', label: 'Todos' },
            { id: 'live', label: 'En juego' },
            { id: 'pending', label: 'Pendientes' },
            { id: 'finished', label: 'Finalizados' }
        ];
        statuses.forEach(s => {
            const btn = document.createElement('button');
            btn.dataset.statusBtn = s.id;
            btn.className = 'admin-status-chip';
            btn.textContent = s.label;
            btn.onclick = () => setAdminStatusFilter(s.id);
            rightGroup.appendChild(btn);
        });

        const sortBtn = document.createElement('button');
        sortBtn.id = 'btn-sort';
        sortBtn.className = 'admin-sort-chip';
        sortBtn.onclick = () => toggleAdminSort();
        sortBtn.innerHTML = `<i class="fas fa-sort-amount-down"></i> <span id="sort-text">${activeAdminSort === 'time' ? 'Hora' : 'ID'}</span>`;
        sortBtn.title = 'Cambiar orden de partidos';
        rightGroup.appendChild(sortBtn);

        phaseNav.appendChild(rightGroup);
    }

    // Actualizar estilos de botones de fase y estado sin destruir el buscador
    phaseNav.querySelectorAll('button[data-phase-btn]').forEach(btn => {
        const isActive = btn.dataset.phaseBtn === activeAdminPhase;
        btn.classList.toggle('is-active', isActive);
    });

    const existingSearch = document.getElementById('adminSearch');
    const searchValue = existingSearch ? existingSearch.value : '';

    const adminCatContainer = document.getElementById('admin-categories');
    if (adminCatContainer) {
        if (activeAdminPhase === 'playoff') adminCatContainer.classList.add('phase-playoff');
        else adminCatContainer.classList.remove('phase-playoff');
    }

    renderCategoryTabs('admin-categories', activeAdminCat, (cat) => {
        activeAdminCat = cat;
        activeAdminGroup = 'ALL';
        activeAdminTime = 'ALL';
        initAdmin();
    });

    list.innerHTML = '';

    // START FILTERING LOGIC
    let baseList = tournamentData.matches || [];
    const currentSearchTerm = searchValue.toLowerCase().trim();
    list.dataset.activeCat = currentSearchTerm.length > 0 ? 'all' : getCategoryClass(activeAdminCat);

    if (currentSearchTerm.length > 0) {
        // GLOBAL SEARCH MODE
        baseList = baseList.filter(m =>
            (m.teamA || '').toLowerCase().includes(currentSearchTerm) ||
            (m.teamB || '').toLowerCase().includes(currentSearchTerm) ||
            (m.court && m.court.toLowerCase().includes(currentSearchTerm)) ||
            (m.group && m.group.toString().toLowerCase().includes(currentSearchTerm)) ||
            (m.matchName && m.matchName.toLowerCase().includes(currentSearchTerm))
        );
    } else {
        // NORMAL NAV MODE
        baseList = baseList.filter(m => m.category === activeAdminCat);

        if (activeAdminPhase === 'group') {
            baseList = baseList.filter(m => !m.stage || m.stage === 'group');
        } else {
            baseList = baseList.filter(m => ['quarter', 'semi', 'final'].includes(m.stage));
        }
    }

    // --- NUEVA BARRA DE SUB-FILTROS POR GRUPO DE LA CATEGORÍA Y POR HORA ---
    let subFiltersBar = document.getElementById('admin-subfilters-bar');
    if (!subFiltersBar) {
        subFiltersBar = document.createElement('div');
        subFiltersBar.id = 'admin-subfilters-bar';
        subFiltersBar.className = 'admin-subfilters-bar';
        subFiltersBar.addEventListener('click', (e) => {
            const resetBtn = e.target.closest('[data-asf-reset]');
            if (resetBtn) {
                e.preventDefault();
                resetAdminSubFilters();
                return;
            }
            const groupBtn = e.target.closest('[data-asf-group]');
            if (groupBtn) {
                e.preventDefault();
                const grp = groupBtn.getAttribute('data-asf-group');
                if (grp === 'ALL') {
                    setAdminGroupFilter('ALL');
                } else if (activeAdminGroup === grp) {
                    setAdminGroupFilter('ALL');
                } else {
                    const cnt = Number(groupBtn.getAttribute('data-asf-count') || '0');
                    if (cnt === 0 && activeAdminTime !== 'ALL') {
                        activeAdminTime = 'ALL';
                    }
                    setAdminGroupFilter(grp);
                }
                return;
            }
            const timeBtn = e.target.closest('[data-asf-time]');
            if (timeBtn) {
                e.preventDefault();
                const tm = timeBtn.getAttribute('data-asf-time');
                if (tm === 'ALL') {
                    setAdminTimeFilter('ALL');
                } else if (activeAdminTime === tm) {
                    setAdminTimeFilter('ALL');
                } else {
                    const cnt = Number(timeBtn.getAttribute('data-asf-count') || '0');
                    if (cnt === 0 && activeAdminGroup !== 'ALL') {
                        activeAdminGroup = 'ALL';
                    }
                    setAdminTimeFilter(tm);
                }
            }
        });
        if (adminCatContainer && adminCatContainer.parentNode) {
            adminCatContainer.parentNode.insertBefore(subFiltersBar, adminCatContainer.nextSibling);
        }
    }
    subFiltersBar.style.display = (adminViewMode === 'list') ? 'flex' : 'none';

    const availableGroups = activeAdminPhase === 'group'
        ? [...new Set(baseList.map(m => m.group).filter(Boolean))].sort()
        : [...new Set(baseList.map(m => m.matchName || m.stage).filter(Boolean))];
    if (activeAdminGroup !== 'ALL' && !availableGroups.includes(activeAdminGroup)) {
        activeAdminGroup = 'ALL';
    }

    const listAfterGroup = activeAdminGroup === 'ALL'
        ? baseList
        : baseList.filter(m => activeAdminPhase === 'group' ? m.group === activeAdminGroup : (m.matchName || m.stage) === activeAdminGroup);

    const availableTimes = [...new Set(baseList.map(m => m.time || 'TBD').filter(Boolean))].sort((a, b) => {
        if (a === 'TBD') return 1;
        if (b === 'TBD') return -1;
        return a.localeCompare(b);
    });
    if (activeAdminTime !== 'ALL' && !availableTimes.includes(activeAdminTime)) {
        activeAdminTime = 'ALL';
    }

    const listAfterTimeOnly = activeAdminTime === 'ALL'
        ? baseList
        : baseList.filter(m => (m.time || 'TBD') === activeAdminTime);

    const groupLabelTitle = activeAdminPhase === 'group' ? 'GRUPO:' : 'RONDA:';
    let subHtml = '';
    if (availableGroups.length > 0) {
        subHtml += `<div class="asf-group"><span class="asf-label"><i class="fas fa-layer-group"></i> ${groupLabelTitle}</span>`;
        subHtml += `<button type="button" class="asf-chip ${activeAdminGroup === 'ALL' ? 'is-active' : ''}" data-asf-group="ALL" data-asf-count="${listAfterTimeOnly.length}">Todos <span>(${listAfterTimeOnly.length})</span></button>`;
        availableGroups.forEach(g => {
            const cnt = listAfterTimeOnly.filter(m => activeAdminPhase === 'group' ? m.group === g : (m.matchName || m.stage) === g).length;
            const chipTxt = activeAdminPhase === 'group' ? `Grupo ${safeHtml(g)}` : safeHtml(g);
            subHtml += `<button type="button" class="asf-chip ${activeAdminGroup === g ? 'is-active' : ''} ${cnt === 0 ? 'is-zero' : ''}" data-asf-group="${safeHtml(g)}" data-asf-count="${cnt}">${chipTxt} <span>(${cnt})</span></button>`;
        });
        subHtml += `</div>`;
    }

    if (availableTimes.length > 0) {
        subHtml += `<div class="asf-group"><span class="asf-label"><i class="far fa-clock"></i> HORA:</span>`;
        subHtml += `<button type="button" class="asf-chip asf-time-chip ${activeAdminTime === 'ALL' ? 'is-active' : ''}" data-asf-time="ALL" data-asf-count="${listAfterGroup.length}">Todas <span>(${listAfterGroup.length})</span></button>`;
        availableTimes.forEach(t => {
            const cnt = listAfterGroup.filter(m => (m.time || 'TBD') === t).length;
            const slotCls = activeAdminPhase === 'group' ? getTimeClass(t, availableTimes) : '';
            const dotHtml = slotCls ? `<span class="asf-time-dot"></span>` : '';
            subHtml += `<button type="button" class="asf-chip asf-time-chip ${slotCls} ${activeAdminTime === t ? 'is-active' : ''} ${cnt === 0 ? 'is-zero' : ''}" data-asf-time="${safeHtml(t)}" data-asf-count="${cnt}">${dotHtml}${safeHtml(formatMatchTimeRange(t))} <span>(${cnt})</span></button>`;
        });
        subHtml += `</div>`;
    }

    if (activeAdminGroup !== 'ALL' || activeAdminTime !== 'ALL') {
        subHtml += `<button type="button" class="asf-reset-btn" data-asf-reset="1"><i class="fas fa-times-circle"></i> Quitar filtro</button>`;
    }
    subFiltersBar.innerHTML = subHtml;

    // Aplicar filtro de Grupo y Hora sobre baseList antes de calcular contadores de estado
    if (activeAdminGroup !== 'ALL') {
        baseList = baseList.filter(m => activeAdminPhase === 'group' ? m.group === activeAdminGroup : (m.matchName || m.stage) === activeAdminGroup);
    }
    if (activeAdminTime !== 'ALL') {
        baseList = baseList.filter(m => (m.time || 'TBD') === activeAdminTime);
    }

    // Actualizar contadores en chips de estado
    const countLive = baseList.filter(m => m.status === 'live').length;
    const countPending = baseList.filter(m => m.status === 'pending').length;
    const countFinished = baseList.filter(m => m.status === 'finished').length;
    const countMap = { all: baseList.length, live: countLive, pending: countPending, finished: countFinished };
    const labelMap = { all: 'Todos', live: 'En juego', pending: 'Pendientes', finished: 'Finalizados' };

    phaseNav.querySelectorAll('button[data-status-btn]').forEach(btn => {
        const key = btn.dataset.statusBtn;
        btn.classList.toggle('is-active', key === activeAdminStatus);
        btn.textContent = `${labelMap[key]} (${countMap[key]})`;
    });

    const sortTxt = document.getElementById('sort-text');
    if (sortTxt) sortTxt.textContent = activeAdminSort === 'time' ? 'Hora' : 'ID';

    let filtered = activeAdminStatus === 'all'
        ? [...baseList]
        : baseList.filter(m => m.status === activeAdminStatus);

    // Sort Logic
    if (activeAdminSort === 'time') {
        filtered.sort((a, b) => {
            if (a.time === 'TBD') return 1;
            if (b.time === 'TBD') return -1;
            return (a.time || '').localeCompare(b.time || '') || a.id - b.id;
        });
    } else {
        filtered.sort((a, b) => a.id - b.id);
    }

    // Aviso en vista de Eliminatorias si todavía faltan partidos de Fase de Grupos en esta categoría
    if (activeAdminPhase === 'playoff' && currentSearchTerm.length === 0 && activeAdminCat) {
        const pendingGroupMatches = tournamentData.matches.filter(
            m => m.category === activeAdminCat && (!m.stage || m.stage === 'group') && m.status !== 'finished'
        ).length;
        if (pendingGroupMatches > 0) {
            const banner = document.createElement('div');
            banner.className = 'admin-warning-banner';
            banner.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <span><strong>Cruces provisionales:</strong> Todavía quedan <strong>${pendingGroupMatches}</strong> partidos de fase de grupos sin finalizar en ${safeHtml(activeAdminCat)}.</span>`;
            list.appendChild(banner);
        }
    }

    if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'admin-empty-state';
        empty.innerHTML = `<i class="fas fa-inbox"></i><p>No hay partidos que coincidan con este filtro.</p>`;
        list.appendChild(empty);
        return;
    }

    filtered.forEach(match => {
        const item = document.createElement('div');
        const isFin = match.status === 'finished';
        const isLive = match.status === 'live';
        const scoreDisabledAttr = isFin ? 'disabled title="Pulsa REABRIR para modificar el marcador"' : '';
        // Add stage class if active phase is playoff, OR time class if group
        let specialClass = '';
        if (activeAdminPhase === 'playoff' && match.stage) {
            specialClass = `stage-${match.stage}`;
        } else if (activeAdminPhase === 'group') {
            specialClass = getTimeClass(match.time, availableTimes);
        }
        const statusCardClass = isLive ? 'card-live' : (isFin ? 'card-finished' : 'card-pending');
        const catCardClass = `cat-card-${getCategoryClass(match.category)}`;

        item.className = `admin-match-card ${specialClass} ${catCardClass} ${statusCardClass}`;

        const timeRangeLabel = formatMatchTimeRange(match.time);
        const headerHTML = activeAdminPhase === 'playoff'
            ? `
                <div style="display:flex; flex-direction:column; gap:2px;">
                    <div class="amc-stage-title">${safeHtml(match.matchName || '')}</div>
                    <div class="amc-header-details">
                        <span class="editable-detail" onclick="editMatchDetail(${match.id}, 'time')">${safeHtml(timeRangeLabel)}</span>
                        <span>·</span>
                        <span class="editable-detail" onclick="editMatchDetail(${match.id}, 'court')">${safeHtml(match.court || 'TBD')}</span>
                    </div>
                </div>
            `
            : `
                <div class="amc-header-details">
                    <span class="editable-detail" onclick="editMatchDetail(${match.id}, 'time')">${safeHtml(timeRangeLabel)}</span>
                    <span>·</span>
                    <span class="editable-detail" onclick="editMatchDetail(${match.id}, 'court')">${safeHtml(match.court)}</span>
                    ${match.group ? `<span class="amc-group-tag">G.${safeHtml(match.group)}</span>` : ''}
                </div>
            `;

        const statusBadgeClass = isLive ? 'amc-status-live' : (isFin ? 'amc-status-finished' : 'amc-status-pending');
        const actionBtnClass = match.status === 'pending' ? 'btn-action-start' : (isLive ? 'btn-action-finish' : 'btn-action-reopen');

        item.innerHTML = `
            <div class="amc-header">
                ${headerHTML}
                <div class="amc-cat">${safeHtml(match.category)}</div>
            </div>
            <div class="amc-body">
                <div class="amc-team-row">
                    <span class="amc-team-name editable" onclick="editTeamName(${match.id}, 'teamA')">${safeHtml(match.teamA)}</span>
                    <div class="amc-score-control">
                        <button type="button" class="ctrl-btn btn-minus" ${scoreDisabledAttr} onclick="updateScore(${match.id}, 'teamA', -1)" aria-label="Restar juego pareja A">−</button>
                        <span class="score-val" data-score-a="${match.id}">${(match.scoreA == null || isNaN(match.scoreA)) ? 0 : match.scoreA}</span>
                        <button type="button" class="ctrl-btn btn-plus" ${scoreDisabledAttr} onclick="updateScore(${match.id}, 'teamA', 1)" aria-label="Sumar juego pareja A">+</button>
                    </div>
                </div>
                <div class="amc-team-row">
                    <span class="amc-team-name editable" onclick="editTeamName(${match.id}, 'teamB')">${safeHtml(match.teamB)}</span>
                    <div class="amc-score-control">
                        <button type="button" class="ctrl-btn btn-minus" ${scoreDisabledAttr} onclick="updateScore(${match.id}, 'teamB', -1)" aria-label="Restar juego pareja B">−</button>
                        <span class="score-val" data-score-b="${match.id}">${(match.scoreB == null || isNaN(match.scoreB)) ? 0 : match.scoreB}</span>
                        <button type="button" class="ctrl-btn btn-plus" ${scoreDisabledAttr} onclick="updateScore(${match.id}, 'teamB', 1)" aria-label="Sumar juego pareja B">+</button>
                    </div>
                </div>
            </div>
            <div class="amc-footer">
                <span class="amc-status ${statusBadgeClass}">
                    ${isFin ? 'FINALIZADO' : (isLive ? '<span class="live-dot-inline"></span> EN JUEGO' : 'PENDIENTE')}
                </span>
                <div style="display:flex; gap:0.45rem;">
                    <button class="btn-reopen btn-icon-edit" onclick="adminEditMatch(${match.id})" title="Editar detalles"><i class="fas fa-pen"></i></button>
                    <button class="btn-reopen ${actionBtnClass}" onclick="toggleMatchStatus(${match.id})">
                        ${match.status === 'pending' ? 'INICIAR' : (isLive ? 'FINALIZAR' : 'REABRIR')}
                    </button>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
}

function setAdminStatusFilter(status) {
    activeAdminStatus = status;
    initAdmin();
}
window.setAdminStatusFilter = setAdminStatusFilter;

function setAdminGroupFilter(grp) {
    activeAdminGroup = grp || 'ALL';
    initAdmin();
}
window.setAdminGroupFilter = setAdminGroupFilter;

function setAdminTimeFilter(time) {
    activeAdminTime = time || 'ALL';
    initAdmin();
}
window.setAdminTimeFilter = setAdminTimeFilter;

function resetAdminSubFilters() {
    activeAdminGroup = 'ALL';
    activeAdminTime = 'ALL';
    initAdmin();
}
window.resetAdminSubFilters = resetAdminSubFilters;

function setPublicMatchesGroup(grp) {
    activeMatchesGroup = grp || 'ALL';
    renderMatches();
}
window.setPublicMatchesGroup = setPublicMatchesGroup;

function setPublicMatchesTime(time) {
    activeMatchesTime = time || 'ALL';
    renderMatches();
}
window.setPublicMatchesTime = setPublicMatchesTime;

// Renombrado permanente de parejas en todo su grupo + eliminatorias + memoria persistente en Firebase
function applyPersistentTeamRename(match, teamKey, rawNewName, options = {}) {
    if (!match || !tournamentData || !Array.isArray(tournamentData.matches)) return 0;
    const currentName = (match[teamKey] || '').trim();
    const newName = (rawNewName || '').trim();
    if (!newName || newName === currentName) return 0;

    const isPlayoffMatch = Boolean(match.stage && match.stage !== 'group');
    const isAutoResetKeyword = /^(AUTO|AUTOMATICO|AUTOMÁTICO)$/i.test(newName);

    // Si escribe AUTO en una eliminatoria, devuelve ese lado al cálculo automático del Reloj Suizo
    if (isPlayoffMatch && isAutoResetKeyword) {
        if (teamKey === 'teamA') delete match.lockedTeamA;
        if (teamKey === 'teamB') delete match.lockedTeamB;
        updatePlayoffCalculations();
        return 1;
    }

    tournamentData.teamRenames = normalizeTeamRenames(tournamentData.teamRenames);

    // Comprobar si el nombre anterior existe como pareja real en fase de grupos de esta categoría
    const matchingGroupMatches = tournamentData.matches.filter(m =>
        m.category === match.category &&
        (!m.stage || m.stage === 'group') &&
        (!match.group || m.group === match.group) &&
        (m.teamA === currentName || m.teamB === currentName)
    );

    let updatedCount = 0;
    if (!isPlaceholderTeamName(currentName) && (matchingGroupMatches.length > 0 || options.forceCategoryScope)) {
        // Determinar el grupo exacto de esa pareja para no alterar homónimos en otro grupo distinto
        const targetGroup = match.group || (matchingGroupMatches[0] && matchingGroupMatches[0].group) || '*';
        // Guardar renombrado en formato Array (100% seguro para Firebase: sin "/" ni "." en claves)
        let chained = false;
        tournamentData.teamRenames.forEach(rule => {
            if (rule.category === match.category && rule.group === targetGroup && rule.to === currentName) {
                rule.to = newName;
                chained = true;
            }
        });
        const existingRule = tournamentData.teamRenames.find(rule =>
            rule.category === match.category && rule.group === targetGroup && rule.from === currentName
        );
        if (existingRule) {
            existingRule.to = newName;
        } else if (!chained) {
            tournamentData.teamRenames.push({
                category: match.category,
                group: targetGroup,
                from: currentName,
                to: newName
            });
        }

        tournamentData.matches.forEach(m => {
            if (m.category !== match.category) return;
            const mIsGroup = !m.stage || m.stage === 'group';
            if (mIsGroup && targetGroup !== '*' && m.group !== targetGroup) return;

            let touched = false;
            if (m.teamA === currentName) { m.teamA = newName; touched = true; }
            if (m.teamB === currentName) { m.teamB = newName; touched = true; }
            if (touched) updatedCount++;
        });

        // Si el usuario local tenía seleccionada esta pareja como "Mi Pareja", actualizarla también
        if (localStorage.getItem('somospadel_my_team') === currentName) {
            localStorage.setItem('somospadel_my_team', newName);
        }
    } else {
        // Es un placeholder en eliminatoria ("1º Grupo A", "Ganador Semi 2", "TBD") o un partido aislado:
        // Fijar manualmente en esta eliminatoria con bloqueo para que el cálculo automático no lo borre
        match[teamKey] = newName;
        if (isPlayoffMatch) {
            if (isPlaceholderTeamName(newName)) {
                if (teamKey === 'teamA') delete match.lockedTeamA;
                if (teamKey === 'teamB') delete match.lockedTeamB;
            } else {
                if (teamKey === 'teamA') match.lockedTeamA = true;
                if (teamKey === 'teamB') match.lockedTeamB = true;
            }
        }
        updatedCount = 1;
    }

    return updatedCount;
}
window.applyPersistentTeamRename = applyPersistentTeamRename;

function editTeamName(matchId, teamKey) {
    const match = tournamentData.matches.find(m => m.id === matchId);
    if (!match) return;

    const currentName = match[teamKey];
    const isPlayoff = Boolean(match.stage && match.stage !== 'group');
    const hint = isPlayoff && isPlaceholderTeamName(currentName)
        ? `Asignar pareja manualmente en ${match.matchName || 'esta eliminatoria'} (escribe AUTO para volver al cálculo automático):`
        : `Editar nombre de la pareja en todo su grupo y cuadro (${match.category}${match.group ? ' · Grupo ' + match.group : ''}):`;

    const rawNew = prompt(hint, currentName);
    if (rawNew === null) return; // Cancelado: no hacer nada

    const newName = rawNew.trim();
    if (!newName || newName === currentName) return;

    const count = applyPersistentTeamRename(match, teamKey, newName);
    saveState()
        .then(() => {
            showToast(`Nombre guardado permanentemente en la nube (${count} ${count === 1 ? 'partido' : 'partidos'})`, 'success', 3200);
            refreshAdminView();
        })
        .catch(() => {
            showToast('Guardado en este dispositivo. Pulsa Conectar Nube si falta sesión Firebase.', 'warning', 4500);
            refreshAdminView();
        });
}

function editMatchDetail(matchId, field) {
    const match = tournamentData.matches.find(m => m.id === matchId);
    if (!match) return;

    const currentVal = match[field];
    const label = field === 'time' ? 'Horario (ej: 13:30)' : 'Pista (ej: Pista 5)';
    const newVal = prompt(`Editar ${label}:`, currentVal);

    if (newVal !== null && newVal.trim() !== "" && newVal !== currentVal) {
        pushUndoSnapshot(match, `Cambio ${field} en ${match.teamA} vs ${match.teamB}`);
        match[field] = newVal.trim();
        saveMatchAtomic(matchId).then(() => {
            showToast('Detalle actualizado', 'success', 2000);
            refreshAdminView();
        });
    }
}

function getTimeClass(time, orderedTimes) {
    if (!time) return '';
    const t = String(time).trim();
    if (!t || t.toUpperCase() === 'TBD') return '';

    let slots = Array.isArray(orderedTimes)
        ? orderedTimes.map(x => String(x || '').trim()).filter(x => x && x.toUpperCase() !== 'TBD')
        : [];

    if (slots.length === 0 && typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) {
        slots = [...new Set(
            tournamentData.matches
                .filter(m => !m.stage || m.stage === 'group')
                .map(m => String(m.time || '').trim())
                .filter(x => x && x.toUpperCase() !== 'TBD')
        )].sort((a, b) => a.localeCompare(b));
    }

    const idx = slots.indexOf(t);
    if (idx !== -1) {
        return `time-slot-${(idx % 8) + 1}`;
    }

    // Fallback determinista si la hora no estaba en la lista
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    return `time-slot-${(hash % 8) + 1}`;
}

function setAdminPhase(phase) {
    activeAdminPhase = phase;
    activeAdminGroup = 'ALL';
    activeAdminTime = 'ALL';
    initAdmin();
}

function toggleAdminSort() {
    activeAdminSort = activeAdminSort === 'id' ? 'time' : 'id';
    initAdmin();
    // Update button text
    const txt = document.getElementById('sort-text');
    if (txt) {
        txt.textContent = activeAdminSort === 'time' ? 'Hora' : 'ID';
    }
}

function updateScore(id, team, delta) {
    if (typeof isAdminReadOnly === 'function' && isAdminReadOnly()) {
        showToast('🔒 Modo Solo Lectura activo. Desbloquea el candado para editar.', 'warning', 3000);
        return;
    }
    const match = tournamentData.matches.find(m => String(m.id) === String(id));
    if (!match) return;

    // Bloquear edición accidental en partidos ya finalizados
    if (match.status === 'finished') {
        showToast('Partido finalizado. Pulsa REABRIR para modificar el marcador.', 'warning', 3500);
        return;
    }

    if (typeof triggerHaptic === 'function') triggerHaptic(8);
    pushUndoSnapshot(match, `Marcador ${match.teamA} vs ${match.teamB}`);
    if (match.scoreA == null || isNaN(match.scoreA)) match.scoreA = 0;
    if (match.scoreB == null || isNaN(match.scoreB)) match.scoreB = 0;

    if (team === 'teamA') match.scoreA = Math.min(12, Math.max(0, parseInt(match.scoreA, 10) + delta));
    else match.scoreB = Math.min(12, Math.max(0, parseInt(match.scoreB, 10) + delta));

    // Si estaba pendiente y se suma un juego, pasarlo automáticamente a EN JUEGO (LIVE)
    let statusChangedToLive = false;
    if (match.status === 'pending' && delta > 0) {
        match.status = 'live';
        statusChangedToLive = true;
    }

    saveMatchAtomic(id, { immediate: false });
    if (typeof recordAdminAudit === 'function') {
        recordAdminAudit('score', `${match.teamA} ${match.scoreA}-${match.scoreB} ${match.teamB}`);
    }

    // Si el partido sigue en el mismo estado (ej. ya estaba LIVE) y estamos en vista lista/pistas/cuadrante,
    // actualizar el marcador en el DOM a 0ms sin destruir el scroll ni perder foco ("como la seda")
    const selector = team === 'teamA' ? `[data-score-a="${id}"]` : `[data-score-b="${id}"]`;
    const scoreNodes = document.querySelectorAll(selector);
    if (!statusChangedToLive && scoreNodes.length > 0 && adminViewMode !== 'standings') {
        const newVal = team === 'teamA' ? match.scoreA : match.scoreB;
        scoreNodes.forEach(node => {
            node.textContent = newVal;
            node.classList.remove('score-pop');
            void node.offsetWidth;
            node.classList.add('score-pop');
        });
        updateUndoButtonUI();
    } else {
        const scrollY = window.scrollY;
        refreshAdminView();
        window.scrollTo({ top: scrollY, behavior: 'instant' });
    }
}

function toggleMatchStatus(id) {
    if (typeof isAdminReadOnly === 'function' && isAdminReadOnly()) {
        showToast('🔒 Modo Solo Lectura activo. Desbloquea el candado para cambiar estados.', 'warning', 3000);
        return;
    }
    const match = tournamentData.matches.find(m => String(m.id) === String(id));
    if (!match) return;

    const isPlayoff = match.stage && match.stage !== 'group';
    const sA = (match.scoreA == null || isNaN(match.scoreA)) ? 0 : parseInt(match.scoreA, 10);
    const sB = (match.scoreB == null || isNaN(match.scoreB)) ? 0 : parseInt(match.scoreB, 10);

    // Validaciones antes de pasar a FINALIZADO
    if (match.status === 'live') {
        if (isPlayoff && sA === sB) {
            showToast('No puede haber empate en eliminatorias. Introduce un ganador antes de finalizar.', 'error', 5000);
            return;
        }
        if (!isPlayoff && sA === 0 && sB === 0) {
            if (!confirm('El marcador está 0 - 0. ¿Seguro que quieres finalizar este partido con empate 0-0?')) {
                return;
            }
        }
    }

    // Aviso si se intenta iniciar una eliminatoria sin parejas reales asignadas
    if (match.status === 'pending' && isPlayoff) {
        const placeholderPattern = /^(TBD|Ganador |\dº Grupo )/i;
        if (placeholderPattern.test(match.teamA || '') || placeholderPattern.test(match.teamB || '')) {
            if (!confirm(`⚠️ Esta eliminatoria todavía tiene parejas provisionales (${match.teamA} vs ${match.teamB}). ¿Iniciar igualmente?`)) {
                return;
            }
        }
    }

    pushUndoSnapshot(match, `Estado ${match.teamA} vs ${match.teamB}`);
    // Cycle: pending -> live -> finished -> pending
    if (match.status === 'pending') {
        match.status = 'live';
        if (match.scoreA == null) match.scoreA = 0;
        if (match.scoreB == null) match.scoreB = 0;
    } else if (match.status === 'live') {
        match.scoreA = sA;
        match.scoreB = sB;
        match.status = 'finished';
        if (match.stage === 'final') {
            triggerConfetti();
            showToast(`🏆 ¡Campeones en ${match.category}!`, 'success', 6000);
        }
    } else {
        match.status = 'pending';
    }
    saveMatchAtomic(match.id);
    if (typeof recordAdminAudit === 'function') {
        recordAdminAudit('status', `${match.teamA} vs ${match.teamB} → ${match.status.toUpperCase()} (${match.scoreA ?? 0}-${match.scoreB ?? 0})`);
    }
    refreshAdminView();
    renderLiveFeed();
}

function resetMatchToPending(id) {
    if (typeof isAdminReadOnly === 'function' && isAdminReadOnly()) {
        showToast('🔒 Modo Solo Lectura activo. Desbloquea el candado para restablecer partidos.', 'warning', 3000);
        return;
    }
    const match = tournamentData.matches.find(m => String(m.id) === String(id));
    if (!match) return;

    if (!confirm(`¿Restablecer el partido "${match.teamA} vs ${match.teamB}" a PENDIENTE con marcador 0 - 0?`)) {
        return;
    }

    pushUndoSnapshot(match, `Restablecer ${match.teamA} vs ${match.teamB}`);
    match.status = 'pending';
    match.scoreA = 0;
    match.scoreB = 0;
    delete match.tiebreakWinner;
    delete match.winner;

    saveMatchAtomic(match.id);
    if (typeof recordAdminAudit === 'function') {
        recordAdminAudit('reset', `Restablecido ${match.teamA} vs ${match.teamB} → PENDIENTE (0-0)`);
    }
    showToast('↺ Partido restablecido a Pendiente (0 - 0)', 'info', 2600);
    refreshAdminView();
    renderLiveFeed();
}

function simularGrupos() {
    const check = prompt("⚠️ PELIGRO: Esto generará resultados aleatorios para TODOS los partidos de Fase de Grupos.\n(Se guardará un Auto-Backup previo por seguridad)\n\nEscribe SIMULAR para confirmar:");
    if (!check || check.trim().toUpperCase() !== 'SIMULAR') {
        showToast('Simulación cancelada', 'info', 2000);
        return;
    }
    if (typeof createAutoCheckpoint === 'function') {
        createAutoCheckpoint('Antes de Simular Grupos');
    }
    if (typeof recordAdminAudit === 'function') {
        recordAdminAudit('danger', 'Ejecutada simulación de Fase de Grupos');
    }
    let counting = 0;
    tournamentData.matches.forEach(m => {
        if (!m.stage || m.stage === 'group') {
            m.scoreA = Math.floor(Math.random() * 6) + 1;
            m.scoreB = Math.floor(Math.random() * 6) + 1;
            while (m.scoreA === m.scoreB) m.scoreB = Math.floor(Math.random() * 6) + 1;
            m.status = 'finished';
            counting++;
        }
    });
    saveState().then(() => {
        alert(`Se han simulado ${counting} resultados.`);
        location.reload();
    });
}

function resetTotalScores() {
    const check = prompt("⛔ PELIGRO EXTREMO: Esto borrará TODOS los resultados del torneo y regenerará la estructura limpia.\n(Se guardará un Auto-Backup previo por seguridad)\n\nEscribe RESET para confirmar:");
    if (!check || check.trim().toUpperCase() !== 'RESET') {
        showToast('Reset cancelado', 'info', 2000);
        return;
    }
    if (typeof createAutoCheckpoint === 'function') {
        createAutoCheckpoint('Antes de Resetear Torneo');
    }
    if (typeof recordAdminAudit === 'function') {
        recordAdminAudit('danger', 'Torneo reseteado por completo');
    }

    localStorage.removeItem('tournamentData');
    tournamentData = generateInitialData();

    saveState().then(() => {
        alert(`Torneo regenerado con éxito.`);
        location.reload();
    });
}

function exportData() {
    const dataStr = JSON.stringify(tournamentData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tournament_backup_${new Date().getTime()}.json`;
    link.click();

    // Also copy to clipboard for convenience
    navigator.clipboard.writeText(dataStr).then(() => {
        alert("✅ Datos copiados al portapapeles y descargados en un archivo JSON.\n\nPégamelos aquí para que yo pueda 'grabarlos' permanentemente en el código.");
    });
}

// --- DASHBOARD BRACKETS ---

let activeBracketMobileFilter = 'all'; // 'all' | 'quarter' | 'semi' | 'final'

function setBracketMobileFilter(filter) {
    activeBracketMobileFilter = filter;
    renderBrackets();
}
window.setBracketMobileFilter = setBracketMobileFilter;

function renderBrackets() {
    const container = document.getElementById('brackets-container');
    if (!container) return;
    container.innerHTML = '';

    // Garantizar precisión de Reloj Suizo antes de pintar cualquier llave o clasificado
    if (typeof updatePlayoffCalculations === 'function') updatePlayoffCalculations();

    const favMeta = getFavoriteTeamMeta();
    const favTeam = favMeta ? favMeta.name : (localStorage.getItem('somospadel_my_team') || '');
    if (!activePlayoffCat && favMeta) activePlayoffCat = favMeta.category;
    const cat = activePlayoffCat;
    if (!cat) return;

    if (favMeta && favMeta.category !== cat) {
        const jumpBanner = document.createElement('div');
        jumpBanner.className = 'my-focus-jump-bar';
        jumpBanner.innerHTML = `
            <div class="mfj-left">
                <i class="fas fa-star"></i>
                <span>Estás viendo el cuadro de <strong>${safeHtml(cat)}</strong> · Tu pareja compite en <strong>${safeHtml(favMeta.category)}</strong></span>
            </div>
            <button type="button" class="mfj-btn" onclick="goToMyPlayoffs('${safeHtml(favMeta.category)}')">
                Ir a mi cuadro <i class="fas fa-arrow-right"></i>
            </button>
        `;
        container.appendChild(jumpBanner);
    }

    const qualReport = getCategoryQualificationReport(cat);
    const quarters = tournamentData.matches.filter(m => m.category === cat && m.stage === 'quarter');
    const semis = tournamentData.matches.filter(m => m.category === cat && m.stage === 'semi');
    const final = tournamentData.matches.find(m => m.category === cat && m.stage === 'final');

    if (!quarters.length && !semis.length && !final) {
        container.innerHTML = '<div style="text-align:center; padding: 3.5rem 1rem; color: #475569; font-size: 1.05rem; font-weight: 700;">Las eliminatorias para esta categoría aún no están configuradas.</div>';
        return;
    }

    const catSlug = typeof getCategoryClass === 'function' ? getCategoryClass(cat) : 'default';
    const allPlayoffMatches = [...quarters, ...semis, ...(final ? [final] : [])];
    const finishedCount = allPlayoffMatches.filter(m => m.status === 'finished').length;
    const livePlayoffCount = allPlayoffMatches.filter(m => m.status === 'live').length;
    const totalLiveInCat = livePlayoffCount + qualReport.liveGroupMatches;
    const totalMatches = allPlayoffMatches.length;
    const progressPct = totalMatches ? Math.round((finishedCount / totalMatches) * 100) : 0;
    const totalGames = allPlayoffMatches.reduce((acc, m) => {
        if (m.status === 'finished' || m.status === 'live') {
            return acc + (parseInt(m.scoreA, 10) || 0) + (parseInt(m.scoreB, 10) || 0);
        }
        return acc;
    }, 0);

    // Estado real y exacto de cada etapa del stepper (sin falsear Grupos)
    const gDone = qualReport.allGroupsClosed;
    const gActive = qualReport.anyGroupStarted && !gDone;
    const qDone = quarters.length > 0 && quarters.every(m => m.status === 'finished');
    const qActive = quarters.some(m => m.status === 'live' || m.status === 'finished');
    const sDone = semis.length > 0 && semis.every(m => m.status === 'finished');
    const sActive = semis.some(m => m.status === 'live' || m.status === 'finished');
    const fDone = Boolean(final && final.status === 'finished');
    const fActive = Boolean(final && (final.status === 'live' || final.status === 'finished'));

    // Determinar campeón y subcampeón si la final ha acabado
    let championName = '';
    let runnerUpName = '';
    let finalScoreStr = '';
    if (fDone && final) {
        const sA = parseInt(final.scoreA, 10) || 0;
        const sB = parseInt(final.scoreB, 10) || 0;
        const aWins = sA > sB || (sA === sB && final.tiebreakWinner === 'A');
        championName = aWins ? final.teamA : final.teamB;
        runnerUpName = aWins ? final.teamB : final.teamA;
        finalScoreStr = aWins ? `${sA} - ${sB}` : `${sB} - ${sA}`;
    }

    const syncStamp = window.__lastRealtimeSyncAt
        ? window.__lastRealtimeSyncAt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : 'EN VIVO';

    const wrapper = document.createElement('div');
    wrapper.className = `brackets-wrapper po-wow-wrapper po-cat-${catSlug}`;

    // 1. HERO BANNER "CAMINO A LA GRAN FINAL" + INDICADOR RELOJ SUIZO EN TIEMPO REAL
    const hero = document.createElement('div');
    hero.className = `po-hero-banner po-cat-${catSlug}`;
    hero.innerHTML = `
        <div class="po-hero-top">
            <div class="po-hero-left">
                <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.45rem;">
                    <span class="po-hero-badge" style="margin-bottom:0;"><i class="fas fa-crown"></i> CUADRO OFICIAL · ${safeHtml(cat.toUpperCase())}</span>
                    <span class="po-swiss-live-pill"><span class="po-live-dot"></span> TIEMPO REAL · ${safeHtml(syncStamp)}</span>
                </div>
                <h3 class="po-hero-title">Camino a la Gran Final</h3>
                <div class="po-kpi-strip">
                    <div class="po-kpi-pill">
                        <i class="fas fa-users"></i>
                        <span>Grupos: <strong>${qualReport.finishedGroupMatches}/${qualReport.totalGroupMatches}</strong> ${gDone ? '✔' : ''}</span>
                    </div>
                    <div class="po-kpi-pill">
                        <i class="fas fa-sitemap"></i>
                        <span>Eliminatorias: <strong>${finishedCount}/${totalMatches}</strong></span>
                    </div>
                    <div class="po-kpi-pill">
                        <i class="fas fa-fire"></i>
                        <span><strong>${totalGames}</strong> juegos cuadro</span>
                    </div>
                    ${totalLiveInCat > 0
                        ? `<div class="po-kpi-pill po-kpi-live"><span class="po-live-dot"></span><strong>${totalLiveInCat} EN PISTA AHORA</strong></div>`
                        : (fDone
                            ? `<div class="po-kpi-pill po-kpi-champ"><i class="fas fa-trophy"></i><strong>¡CAMPEONES!</strong></div>`
                            : `<div class="po-kpi-pill"><i class="fas fa-check-double"></i><strong>${progressPct}%</strong> completado</div>`)}
                </div>
            </div>
            <div class="po-hero-trophy" aria-hidden="true">
                <svg viewBox="0 0 80 80" width="70" height="70">
                    <defs>
                        <linearGradient id="poGold" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#fef08a"/>
                            <stop offset="50%" stop-color="#f59e0b"/>
                            <stop offset="100%" stop-color="#b45309"/>
                        </linearGradient>
                    </defs>
                    <circle cx="40" cy="40" r="36" fill="rgba(255,255,255,0.22)"/>
                    <path d="M24 20h32v14c0 9.5-7 17-16 17s-16-7.5-16-17V20z" fill="url(#poGold)" stroke="#ffffff" stroke-width="2"/>
                    <path d="M24 24h-7c0 8 3 13 9 14M56 24h7c0 8-3 13-9 14" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
                    <rect x="36" y="50" width="8" height="10" fill="url(#poGold)"/>
                    <rect x="27" y="59" width="26" height="6" rx="3" fill="#ffffff"/>
                    <circle cx="40" cy="31" r="4.5" fill="#ccff00" stroke="#ffffff" stroke-width="1.5"/>
                </svg>
            </div>
        </div>

        <div class="po-stepper">
            <div class="po-step ${gDone ? 'is-done' : (gActive ? 'is-active' : '')}">
                <div class="po-step-dot">${gDone ? '<i class="fas fa-check"></i>' : 'G'}</div>
                <span>Grupos</span>
            </div>
            ${quarters.length > 0 ? `
            <div class="po-step-line ${(gDone || qActive) ? 'is-filled' : ''}"></div>
            <div class="po-step ${qDone ? 'is-done' : (qActive ? 'is-active' : '')}">
                <div class="po-step-dot">${qDone ? '<i class="fas fa-check"></i>' : '1/4'}</div>
                <span>Cuartos</span>
            </div>
            ` : ''}
            ${semis.length > 0 ? `
            <div class="po-step-line ${((quarters.length === 0 && gDone) || qDone || sActive) ? 'is-filled' : ''}"></div>
            <div class="po-step ${sDone ? 'is-done' : (sActive ? 'is-active' : '')}">
                <div class="po-step-dot">${sDone ? '<i class="fas fa-check"></i>' : '1/2'}</div>
                <span>Semis</span>
            </div>
            ` : ''}
            <div class="po-step-line ${(sDone || fActive) ? 'is-filled' : ''}"></div>
            <div class="po-step ${fDone ? 'is-done is-gold' : (fActive ? 'is-active' : '')}">
                <div class="po-step-dot"><i class="fas fa-trophy"></i></div>
                <span>Final</span>
            </div>
        </div>
    `;
    wrapper.appendChild(hero);

    // 1.5. ESTADO EN 1ª PLANA DE LA PAREJA SELECCIONADA EN ESTE CUADRO
    if (favMeta && favMeta.category === cat) {
        const myPlayoffMatches = allPlayoffMatches.filter(m => m.teamA === favTeam || m.teamB === favTeam);
        const myGrpReport = qualReport.groupReports[favMeta.group];
        const myStats = myGrpReport ? myGrpReport.standings.find(s => s.name === favTeam) : null;
        const probs = getCachedPlayoffProbabilities();
        const myProb = probs && probs[favTeam] ? Math.round(parseFloat(probs[favTeam].qualificationProbability)) : null;

        const mySpotlight = document.createElement('div');
        mySpotlight.className = 'po-my-team-spotlight';

        if (myPlayoffMatches.length > 0) {
            const activePoMatch = myPlayoffMatches.find(m => m.status === 'live')
                || myPlayoffMatches.find(m => m.status === 'pending')
                || myPlayoffMatches[myPlayoffMatches.length - 1];
            const rival = activePoMatch.teamA === favTeam ? activePoMatch.teamB : activePoMatch.teamA;
            const stText = activePoMatch.status === 'live'
                ? `🔴 EN JUEGO (${activePoMatch.scoreA ?? 0}-${activePoMatch.scoreB ?? 0})`
                : (activePoMatch.status === 'finished'
                    ? `Finalizado (${activePoMatch.scoreA ?? 0}-${activePoMatch.scoreB ?? 0})`
                    : `${activePoMatch.time || 'Hora por definir'} · ${activePoMatch.court || 'Pista por definir'}`);
            const stateLabel = myStats && myStats.qualStatus === 'locked' ? '🔒 CLASIFICADO CONFIRMADO' : '⚡ CRUCE PROVISIONAL EN VIVO';

            mySpotlight.innerHTML = `
                <div class="pmts-left">
                    <span class="pmts-badge"><i class="fas fa-star"></i> TU CRUCE EN ELIMINATORIAS · ${stateLabel}</span>
                    <strong>${safeHtml(favTeam)} <span style="color:#eab308;">vs</span> ${safeHtml(rival)}</strong>
                    <span class="pmts-meta">${safeHtml(activePoMatch.matchName || activePoMatch.stage.toUpperCase())} · ${safeHtml(stText)}</span>
                </div>
                <button type="button" class="pmts-btn" onclick="openMatchDetailSheet(${activePoMatch.id})">
                    Ver cruce <i class="fas fa-chevron-right"></i>
                </button>
            `;
        } else {
            const posText = myStats ? `${myStats.rank}º en Grupo ${favMeta.group} (${myStats.points} pts · ${myStats.diff >= 0 ? '+' + myStats.diff : myStats.diff} dif)` : `Grupo ${favMeta.group}`;
            mySpotlight.innerHTML = `
                <div class="pmts-left">
                    <span class="pmts-badge"><i class="fas fa-star"></i> TU CAMINO AL CUADRO FINAL · ${safeHtml(favTeam)}</span>
                    <strong>Actualmente vas ${safeHtml(posText)}</strong>
                    <span class="pmts-meta">${myStats && myStats.qualStatus === 'eliminated' ? 'Sin opciones matemáticas de entrar en el corte de este grupo.' : (myProb !== null ? `Probabilidad matemática de clasificación: <strong>${myProb}%</strong> (techo: ${myStats ? myStats.maxPoints : '-'} pts)` : 'Los clasificados avanzan automáticamente al cuadro en tiempo real.')}</span>
                </div>
                <button type="button" class="pmts-btn" onclick="goToMyGroup('${safeHtml(cat)}')">
                    Ver mi grupo <i class="fas fa-list-ol"></i>
                </button>
            `;
        }
        wrapper.appendChild(mySpotlight);
    }

    // 2. PODIO DE CAMPEONES (SI LA FINAL HA FINALIZADO)
    if (fDone && championName) {
        const throne = document.createElement('div');
        throne.className = 'po-champion-throne';
        throne.innerHTML = `
            <div class="po-throne-glow"></div>
            <div class="po-throne-header">
                <span class="po-throne-pill"><i class="fas fa-crown"></i> CAMPEONES ${safeHtml(cat.toUpperCase())}</span>
                <span class="po-throne-score">${safeHtml(finalScoreStr)}</span>
            </div>
            <div class="po-podium-grid">
                <div class="po-podium-card po-podium-1">
                    <div class="po-medal">🥇</div>
                    <div class="po-podium-info">
                        <span class="po-podium-role">CAMPEONES DEL TORNEO</span>
                        <strong>${safeHtml(championName)}</strong>
                    </div>
                </div>
                <div class="po-podium-card po-podium-2">
                    <div class="po-medal">🥈</div>
                    <div class="po-podium-info">
                        <span class="po-podium-role">SUBCAMPEONES</span>
                        <strong>${safeHtml(runnerUpName)}</strong>
                    </div>
                </div>
            </div>
            <button type="button" class="po-share-champ-btn" onclick="shareChampionCard('${safeHtml(cat)}')">
                <i class="fas fa-share-alt"></i> Descargar Tarjeta Campeones (Instagram Stories)
            </button>
        `;
        wrapper.appendChild(throne);
    }

    // 3. FILTRO RÁPIDO DE RONDAS + ÁRBOL DE ELIMINATORIAS EN TIEMPO REAL (LO PRIMERO Y MÁS ACCESIBLE)
    const filterBar = document.createElement('div');
    filterBar.className = 'po-round-filter-bar';
    const filterOpts = [
        { key: 'all', label: 'Cuadro completo', icon: 'fa-sitemap' },
        ...(quarters.length ? [{ key: 'quarter', label: `Cuartos (${quarters.filter(m => m.status === 'finished').length}/${quarters.length})`, icon: 'fa-bolt' }] : []),
        ...(semis.length ? [{ key: 'semi', label: `Semifinales (${semis.filter(m => m.status === 'finished').length}/${semis.length})`, icon: 'fa-fire' }] : []),
        ...(final ? [{ key: 'final', label: `Gran Final${fDone ? ' 🏆' : (final.status === 'live' ? ' 🔴' : '')}`, icon: 'fa-crown' }] : [])
    ];
    filterBar.innerHTML = filterOpts.map(opt => `
        <button type="button" class="po-rf-btn ${activeBracketMobileFilter === opt.key ? 'active' : ''}" onclick="setBracketMobileFilter('${opt.key}')">
            <i class="fas ${opt.icon}"></i> ${opt.label}
        </button>
    `).join('');
    wrapper.appendChild(filterBar);

    const scrollHint = document.createElement('div');
    scrollHint.className = 'po-scroll-hint';
    scrollHint.innerHTML = '<i class="fas fa-arrows-alt-h"></i> Desliza lateralmente para ver todas las rondas o toca una ronda arriba para ampliarla';
    if (activeBracketMobileFilter === 'all') {
        wrapper.appendChild(scrollHint);
    }

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'bracket-scroll-container po-scroll-wow';
    const numVisibleRounds = (quarters.length > 0 ? 1 : 0) + (semis.length > 0 ? 1 : 0) + (final ? 1 : 0);
    const tree = document.createElement('div');
    tree.className = `chess-tree po-rounds-${numVisibleRounds} ${activeBracketMobileFilter !== 'all' ? 'po-single-round-mode' : ''}`;

    // QUARTERS
    if (quarters.length > 0 && (activeBracketMobileFilter === 'all' || activeBracketMobileFilter === 'quarter')) {
        const roundQ = document.createElement('div');
        roundQ.className = 'tree-round round-quarters active';
        roundQ.innerHTML = '<div class="round-title po-rt-quarter"><i class="fas fa-bolt"></i> CUARTOS DE FINAL</div>';
        quarters.forEach((m, idx) => {
            const node = createBracketNode(m, catSlug);
            const pairDiv = document.createElement('div');
            pairDiv.className = 'match-pair';
            pairDiv.appendChild(node);
            if (idx % 2 === 0 && activeBracketMobileFilter === 'all') {
                const fork = document.createElement('div');
                fork.className = 'connector-fork';
                pairDiv.appendChild(fork);
            }
            roundQ.appendChild(pairDiv);
        });
        tree.appendChild(roundQ);
    }

    // SEMIS
    if (semis.length > 0 && (activeBracketMobileFilter === 'all' || activeBracketMobileFilter === 'semi')) {
        const roundS = document.createElement('div');
        roundS.className = 'tree-round round-semis active';
        roundS.innerHTML = '<div class="round-title po-rt-semi"><i class="fas fa-fire"></i> SEMIFINALES</div>';
        semis.forEach(m => {
            const node = createBracketNode(m, catSlug);
            const pairDiv = document.createElement('div');
            pairDiv.className = 'match-pair has-gap';
            pairDiv.appendChild(node);
            if (activeBracketMobileFilter === 'all') {
                const line = document.createElement('div');
                line.className = 'connector-fork-wide';
                pairDiv.appendChild(line);
            }
            roundS.appendChild(pairDiv);
        });
        tree.appendChild(roundS);
    }

    // FINAL
    if (final && (activeBracketMobileFilter === 'all' || activeBracketMobileFilter === 'final')) {
        const roundF = document.createElement('div');
        roundF.className = 'tree-round round-final active';
        roundF.innerHTML = '<div class="round-title po-rt-final"><i class="fas fa-crown"></i> GRAN FINAL</div>';
        const node = createBracketNode(final, catSlug);
        node.classList.add('node-final');
        const pairDiv = document.createElement('div');
        pairDiv.className = 'match-pair';
        pairDiv.style.justifyContent = 'center';
        pairDiv.appendChild(node);
        roundF.appendChild(pairDiv);
        tree.appendChild(roundF);
    }

    scrollContainer.appendChild(tree);
    wrapper.appendChild(scrollContainer);

    // 4. RADAR MATEMÁTICO EN TIEMPO REAL: "¿QUIÉN ESTÁ CLASIFICADO EN CADA GRUPO?"
    const radarSection = document.createElement('div');
    radarSection.className = 'po-qual-radar-card';
    const qualDesc = qualReport.numGroups === 1
        ? `Clasifican directamente las <strong>Top ${qualReport.directQualLimit} parejas</strong> del grupo único`
        : (qualReport.hasBestThirds
            ? `Clasifican <strong>1º y 2º de cada grupo</strong> + los <strong>2 mejores 3º</strong> (8 parejas a Cuartos)`
            : `Clasifican directamente <strong>1º y 2º de cada grupo</strong> (${qualReport.numGroups * qualReport.directQualLimit} parejas al cuadro)`);

    const renderQualStatusPill = (team) => {
        const dest = team.targetSlot ? ` → ${team.targetSlot}` : '';
        if (team.qualStatus === 'locked') {
            return `<span class="pqr-status pqr-locked"><i class="fas fa-lock"></i> CLASIFICADO${safeHtml(dest)}</span>`;
        }
        if (team.qualStatus === 'provisional') {
            return `<span class="pqr-status pqr-prov"><i class="fas fa-bolt"></i> PROVISIONAL${safeHtml(dest)}</span>`;
        }
        if (team.qualStatus === 'best3_candidate') {
            return `<span class="pqr-status pqr-third"><i class="fas fa-medal"></i> RANKING 3º</span>`;
        }
        if (team.qualStatus === 'eliminated') {
            return `<span class="pqr-status pqr-out">Sin opciones</span>`;
        }
        if (team.qualStatus === 'unplayed') {
            return `<span class="pqr-status pqr-wait">Por debutar</span>`;
        }
        return `<span class="pqr-status pqr-fight">En lucha (máx ${team.maxPoints} pts)</span>`;
    };

    const groupsCardsHtml = qualReport.groups.map(g => {
        const gr = qualReport.groupReports[g];
        if (!gr) return '';
        const grpStateHtml = gr.isClosed
            ? `<span class="pqr-grp-pill is-closed"><i class="fas fa-check-circle"></i> Cerrado (${gr.finishedMatches}/${gr.totalMatches})</span>`
            : (gr.liveMatches > 0
                ? `<span class="pqr-grp-pill is-live"><span class="live-dot-inline"></span> En pista (${gr.finishedMatches}/${gr.totalMatches})</span>`
                : `<span class="pqr-grp-pill is-open"><i class="far fa-clock"></i> ${gr.finishedMatches}/${gr.totalMatches} jugados</span>`);

        return `
            <div class="pqr-group-box">
                <div class="pqr-group-head">
                    <strong>GRUPO ${safeHtml(g)}</strong>
                    ${grpStateHtml}
                </div>
                <div class="pqr-rows">
                    ${gr.standings.map(t => {
                        const isInCut = t.rank <= gr.qualLimit;
                        const isFavRow = favTeam && t.name === favTeam;
                        const fmtDiff = t.diff > 0 ? `+${t.diff}` : `${t.diff}`;
                        const liveChip = t.liveMatch
                            ? `<span class="pqr-live-score" title="Jugando en ${safeHtml(t.liveMatch.court || 'Pista')}">🔴 ${t.liveMatch.myScore}-${t.liveMatch.rivalScore}</span>`
                            : '';
                        const hasTieBadge = t.tieInfo
                            ? `<span class="pqr-tie-chip" title="Posición decidida por criterio oficial de desempate">⚖️ Desempate</span>`
                            : '';
                        return `
                            <div class="pqr-team-row ${isInCut ? 'in-cut' : 'out-cut'} ${t.qualStatus === 'locked' ? 'is-locked' : ''} ${isFavRow ? 'is-my-row' : ''}">
                                <div class="pqr-team-main">
                                    <span class="pqr-rank">${t.rank}º</span>
                                    <div class="pqr-name-wrap">
                                        <strong class="pqr-name">${isFavRow ? '⭐ ' : ''}${safeHtml(t.name)}</strong>
                                        <div class="pqr-sub-badges">
                                            ${renderQualStatusPill(t)}
                                            ${liveChip}
                                            ${hasTieBadge}
                                        </div>
                                    </div>
                                </div>
                                <div class="pqr-numbers">
                                    <div class="pqr-num-box is-pts"><strong>${t.points}</strong><span>PTS</span></div>
                                    <div class="pqr-num-box"><strong style="color:${t.diff >= 0 ? '#15803d' : '#dc2626'};">${fmtDiff}</strong><span>DIF</span></div>
                                    <div class="pqr-num-box"><strong>${t.gf}:${t.ga}</strong><span>GF:GC</span></div>
                                    <div class="pqr-num-box"><strong>${t.played}/${t.totalScheduled}</strong><span>PJ</span></div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }).join('');

    let bestThirdsHtml = '';
    if (qualReport.hasBestThirds && qualReport.bestThirdsReport) {
        const btr = qualReport.bestThirdsReport;
        bestThirdsHtml = `
            <div class="pqr-best-thirds-box">
                <div class="pqr-bt-head">
                    <strong><i class="fas fa-medal"></i> Ranking en Vivo de Mejores 3º Puestos (2 billetes a Cuartos)</strong>
                    <span>${btr.antiRematchSwapped ? '🔄 Cruce inteligente anti-revancha activado (evita repetir rival del mismo grupo)' : 'Criterio: 1º PTS > 2º DIF > 3º GF > 4º PG'}</span>
                </div>
                <div class="pqr-bt-grid">
                    ${btr.ranking.map(t => `
                        <div class="pqr-bt-item ${t.thirdRank <= 2 ? 'is-in' : 'is-out'}">
                            <span class="pqr-rank">#${t.thirdRank}</span>
                            <div style="flex:1; min-width:0;">
                                <strong>${safeHtml(t.name)} <small>(3º G.${safeHtml(t.group)})</small></strong>
                                <div style="font-size:0.74rem; color:#475569; font-weight:700;">${t.points} pts · ${t.diff >= 0 ? '+' + t.diff : t.diff} dif · ${t.gf} GF · ${safeHtml(t.assignedQuarter)}</div>
                            </div>
                            <span class="pqr-status ${t.thirdRank <= 2 ? (btr.allGroupsClosed ? 'pqr-locked' : 'pqr-prov') : 'pqr-out'}">
                                ${t.thirdRank <= 2 ? (btr.allGroupsClosed ? '🔒 PASA' : '⚡ EN PASE') : 'Reserva'}
                            </span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    radarSection.innerHTML = `
        <div class="pqr-header">
            <div>
                <div class="pqr-eyebrow"><i class="fas fa-microchip"></i> CONTROL MATEMÁTICO EN TIEMPO REAL</div>
                <h4 class="pqr-title">Estado de Clasificados al Cuadro · ${safeHtml(cat)}</h4>
                <p class="pqr-subtitle">${qualDesc}. Distingue entre <strong>🔒 Clasificado matemático</strong> y <strong>⚡ Clasificado provisional</strong>.</p>
            </div>
            <button type="button" class="pqr-goto-btn" onclick="activeStandingsCat='${safeHtml(cat)}'; switchDashboardTab('standings');">
                <i class="fas fa-table"></i> Ver tablas completas
            </button>
        </div>
        <div class="pqr-groups-grid">${groupsCardsHtml}</div>
        ${bestThirdsHtml}
    `;
    wrapper.appendChild(radarSection);

    // 5. PANEL DE TRANSPARENCIA TOTAL: AUDITORÍA DE EMPATES ACTIVOS + ESCALERA OFICIAL DE 5 CRITERIOS
    const allCategoryTies = [];
    qualReport.groups.forEach(g => {
        const gr = qualReport.groupReports[g];
        if (gr && gr.ties && gr.ties.length > 0) {
            gr.ties.forEach(tr => allCategoryTies.push(tr));
        }
    });

    const transparencySection = document.createElement('div');
    transparencySection.className = 'po-transparency-card';

    const activeTiesHtml = allCategoryTies.length > 0
        ? `
            <div class="pot-audit-list">
                ${allCategoryTies.map(tr => `
                    <div class="pot-tie-item ${tr.impactsCut ? 'impacts-cut' : ''}">
                        <div class="pot-tie-top">
                            <span class="pot-tie-grp">GRUPO ${safeHtml(tr.group)} · EMPATE A ${tr.points} PUNTOS (${tr.minRank}º a ${tr.maxRank}º puesto)</span>
                            ${tr.crossesCutLine
                                ? '<span class="pot-tie-alert is-cut"><i class="fas fa-exclamation-circle"></i> DECIDE PASE AL CUADRO</span>'
                                : (tr.impactsCut
                                    ? '<span class="pot-tie-alert is-seed"><i class="fas fa-random"></i> DECIDE ORDEN DE CRUCE</span>'
                                    : '<span class="pot-tie-alert">Posiciones de grupo</span>')}
                        </div>
                        <div class="pot-tie-teams-strip">
                            ${tr.teams.map(t => `
                                <div class="pot-mini-team">
                                    <strong>${t.rank}º ${safeHtml(t.name)}</strong>
                                    <span>${t.points} pts · DIF ${t.diff >= 0 ? '+' + t.diff : t.diff} (${t.gf} GF − ${t.ga} GC)${tr.isTripleOrMore && t.h2h ? ` · Mini-tabla H2H: ${t.h2h.pts} pts (${t.h2h.diff >= 0 ? '+' + t.h2h.diff : t.h2h.diff})` : ''}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="pot-tie-resolutions">
                            ${tr.explanations.map(ex => `
                                <div class="pot-res-row ${ex.isAbsoluteTie ? 'is-abs-tie' : ''}">
                                    <span class="pot-res-step"><i class="fas fa-check-circle"></i> ${safeHtml(ex.stepTitle)}</span>
                                    <p>${safeHtml(ex.detail)}</p>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `
        : `
            <div class="pot-no-ties">
                <i class="fas fa-check-circle"></i>
                <div>
                    <strong>Sin empates a puntos activos en ${safeHtml(cat)}</strong>
                    <span>${qualReport.anyGroupStarted ? 'Todas las posiciones disputadas están decididas directamente por diferencia de puntos (1º Criterio).' : 'En cuanto finalicen partidos y se produzca cualquier igualdad a puntos, aquí verás el cálculo exacto paso a paso.'}</span>
                </div>
            </div>
        `;

    transparencySection.innerHTML = `
        <div class="pot-header">
            <div class="pot-eyebrow"><i class="fas fa-balance-scale"></i> TRANSPARENCIA OFICIAL DEL TORNEO</div>
            <h4 class="pot-title">Auditoría de Empates en Directo y Criterios Oficiales</h4>
            <p class="pot-subtitle">El sistema calcula automáticamente los pases y desempates aplicando el reglamento oficial en estricto orden jerárquico.</p>
        </div>

        <div class="pot-block-label"><i class="fas fa-search-plus"></i> Desempates detectados ahora mismo en ${safeHtml(cat)} (${allCategoryTies.length})</div>
        ${activeTiesHtml}

        <div class="pot-block-label" style="margin-top:1.1rem;"><i class="fas fa-list-ol"></i> ¿Cómo funciona nuestro criterio en caso de empate? (Orden estricto)</div>
        <div class="pot-criteria-grid">
            <div class="pot-crit-step">
                <span class="pot-crit-num">1º</span>
                <div>
                    <strong>Puntos en Grupo (PTS)</strong>
                    <p>Victoria = <strong>3 pts</strong> · Empate = <strong>1 pt</strong> · Derrota = <strong>0 pts</strong>. Si suena la bocina con empate a juegos (ej. 3-3), el tanto del juego en curso decide el ganador (+3 pts).</p>
                </div>
            </div>
            <div class="pot-crit-step">
                <span class="pot-crit-num">2º</span>
                <div>
                    <strong>Diferencia de Juegos General (DIF)</strong>
                    <p>Resta entre todos los juegos ganados y perdidos en el grupo (<strong>GF − GC</strong>). Ejemplo: +4 supera a +1; −1 supera a −4.</p>
                </div>
            </div>
            <div class="pot-crit-step">
                <span class="pot-crit-num">3º</span>
                <div>
                    <strong>Enfrentamiento Directo (o Mini-tabla)</strong>
                    <p>Si empatan 2 parejas a PTS y DIF, pasa la ganadora de su duelo directo. Si empatan <strong>3 o más parejas</strong>, se calcula una mini-tabla entre ellas. <em>En grupos de 6 a 3 rondas, solo se aplica si todas las parejas empatadas se han enfrentado entre sí; si no, pasa directamente al 4º criterio (GF).</em></p>
                </div>
            </div>
            <div class="pot-crit-step">
                <span class="pot-crit-num">4º</span>
                <div>
                    <strong>Mayor nº de Juegos a Favor (GF)</strong>
                    <p>Si persiste la igualdad (o su duelo directo aún no se ha disputado), se clasifica delante la pareja con más juegos ganados en total.</p>
                </div>
            </div>
            <div class="pot-crit-step">
                <span class="pot-crit-num">5º</span>
                <div>
                    <strong>Sorteo Técnico / Organización</strong>
                    <p>Únicamente si al cerrar todos los partidos del grupo persiste empate técnico absoluto en PTS, DIF, duelo directo y GF.</p>
                </div>
            </div>
        </div>
    `;
    wrapper.appendChild(transparencySection);

    container.appendChild(wrapper);
}

function createBracketNode(match, catSlug = 'default') {
    const node = document.createElement('div');
    const isLive = match.status === 'live';
    const isFinished = match.status === 'finished';
    const favTeam = localStorage.getItem('somospadel_my_team') || '';
    const isMyMatch = favTeam && (match.teamA === favTeam || match.teamB === favTeam);

    node.className = `bracket-node po-node-wow po-node-${match.stage || 'quarter'} po-node-cat-${catSlug} ${isLive ? 'live' : (isFinished ? 'finished' : 'pending')} ${isMyMatch ? 'is-my-bracket-match' : ''}`;
    node.style.cursor = 'pointer';
    node.onclick = (e) => {
        if (e.target.closest('button')) return;
        openMatchDetailSheet(match.id);
    };

    const sA = match.scoreA;
    const sB = match.scoreB;
    const numA = parseInt(sA, 10) || 0;
    const numB = parseInt(sB, 10) || 0;
    const winA = isFinished && (numA > numB || (numA === numB && match.tiebreakWinner === 'A'));
    const winB = isFinished && (numB > numA || (numA === numB && match.tiebreakWinner === 'B'));
    const hasScore = isLive || isFinished;
    const totalG = numA + numB;
    const pctA = totalG > 0 ? Math.round((numA / totalG) * 100) : 50;

    const liveBadgeHtml = isLive
        ? '<div class="node-live-badge"><div class="pulse-dot"></div> EN JUEGO</div>'
        : '';

    const stageIcon = match.stage === 'final' ? 'fa-crown' : (match.stage === 'semi' ? 'fa-fire' : 'fa-bolt');

    const buildSeedBadge = (seedLabel, qualState, teamName) => {
        const isPh = isPlaceholderTeamName(teamName);
        if (!seedLabel && isPh) return '';
        let stateIcon = '';
        let stateCls = 'is-wait';
        if (!isPh && qualState === 'confirmed') {
            stateIcon = '🔒 ';
            stateCls = 'is-locked';
        } else if (!isPh && qualState === 'provisional') {
            stateIcon = '⚡ ';
            stateCls = 'is-prov';
        } else if (qualState === 'live_projected') {
            stateIcon = '🔴 ';
            stateCls = 'is-live';
        }
        const txt = seedLabel || (qualState === 'confirmed' ? 'Clasif.' : 'Prov.');
        return `<span class="po-seed-chip ${stateCls}" title="${qualState === 'confirmed' ? 'Plaza confirmada oficialmente' : (qualState === 'provisional' ? 'Clasificado provisional con los resultados actuales' : 'Pendiente de cierre de ronda previa')}">${stateIcon}${safeHtml(txt)}</span>`;
    };

    const projAHtml = (isPlaceholderTeamName(match.teamA) && match.projectedA)
        ? `<div class="po-live-proj-hint"><span class="live-dot-inline"></span> ${safeHtml(match.projectedA)}</div>`
        : '';
    const projBHtml = (isPlaceholderTeamName(match.teamB) && match.projectedB)
        ? `<div class="po-live-proj-hint"><span class="live-dot-inline"></span> ${safeHtml(match.projectedB)}</div>`
        : '';
    const tiebreakFooterNote = (isFinished && numA === numB && match.tiebreakWinner)
        ? `<div class="po-tb-note"><i class="fas fa-stopwatch"></i> Victoria por tanto del juego en curso al sonar la bocina</div>`
        : '';

    node.innerHTML = `
        ${liveBadgeHtml}
        <div class="node-top-bar">
            <span class="po-node-label" style="display:inline-flex;align-items:center;gap:0.35rem;flex-wrap:wrap;">
                <span><i class="fas ${stageIcon}"></i> ${safeHtml(match.matchName || 'Eliminatoria')}</span>
                ${match.court && match.court !== 'TBD' ? renderCourtPillHtml(match.court, '', true) : ''}
            </span>
            <span class="node-time">
                <i class="far fa-clock"></i> ${match.time && match.time !== 'TBD' ? safeHtml(match.time) : 'Por definir'}
            </span>
        </div>
        <div class="node-content">
            <div class="node-team-row ${winA ? 'winner' : ''} ${isPlaceholderTeamName(match.teamA) ? 'is-placeholder-row' : ''} ${favTeam && match.teamA === favTeam ? 'is-fav-row' : ''}">
                <div class="node-team-left">
                    <div class="node-name-line">
                        ${buildSeedBadge(match.seedLabelA, match.qualStateA, match.teamA)}
                        <span class="node-name">${winA ? (match.stage === 'final' ? '🏆 ' : '✓ ') : ''}${favTeam && match.teamA === favTeam ? '⭐ ' : ''}${safeHtml(match.teamA)}</span>
                    </div>
                    ${projAHtml}
                </div>
                <span class="node-score-box ${winA ? 'is-win-score' : (isLive ? 'is-live-score' : '')}">${hasScore ? numA : '–'}</span>
            </div>
            <div class="node-team-row ${winB ? 'winner' : ''} ${isPlaceholderTeamName(match.teamB) ? 'is-placeholder-row' : ''} ${favTeam && match.teamB === favTeam ? 'is-fav-row' : ''}">
                <div class="node-team-left">
                    <div class="node-name-line">
                        ${buildSeedBadge(match.seedLabelB, match.qualStateB, match.teamB)}
                        <span class="node-name">${winB ? (match.stage === 'final' ? '🏆 ' : '✓ ') : ''}${favTeam && match.teamB === favTeam ? '⭐ ' : ''}${safeHtml(match.teamB)}</span>
                    </div>
                    ${projBHtml}
                </div>
                <span class="node-score-box ${winB ? 'is-win-score' : (isLive ? 'is-live-score' : '')}">${hasScore ? numB : '–'}</span>
            </div>
            ${tiebreakFooterNote}
            ${hasScore && totalG > 0 ? `
                <div class="po-score-split-bar" title="Reparto de juegos (${numA} - ${numB})">
                    <div class="po-split-a" style="width:${pctA}%;"></div>
                    <div class="po-split-b" style="width:${100 - pctA}%;"></div>
                </div>
            ` : ''}
        </div>
        ${match.stage === 'final' && isFinished ? `
            <div class="po-final-footer">
                <button class="share-match-btn" style="width:100%; justify-content:center;" onclick="shareChampionCard('${safeHtml(match.category)}')">
                    <i class="fas fa-trophy"></i> Tarjeta Campeones (Stories)
                </button>
            </div>
        ` : ''}
    `;
    return node;
}

// --- SPONSOR CAROUSEL LOGIC ---
let currentSponsorIndex = 0;
const totalSponsors = 7; // Updated to match sponsor_0.png through sponsor_6.png
let carouselInterval = null;

function scrollSponsors(direction) {
    currentSponsorIndex += direction;

    // Loop around
    if (currentSponsorIndex < 0) currentSponsorIndex = totalSponsors - 1;
    if (currentSponsorIndex >= totalSponsors) currentSponsorIndex = 0;

    updateCarousel();
    resetCarouselTimer(); // Reset timer when manually navigating
}

function goToSponsor(index) {
    currentSponsorIndex = index;
    updateCarousel();
    resetCarouselTimer();
}

function updateCarousel() {
    const track = document.getElementById('sponsorsTrack');
    if (track) {
        track.style.transform = `translateX(-${currentSponsorIndex * 100}%)`;
    }

    // Update dots
    const dots = document.querySelectorAll('.carousel-dot');
    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === currentSponsorIndex);
    });
}

function startCarouselAutoPlay() {
    carouselInterval = setInterval(() => {
        scrollSponsors(1);
    }, 4000); // Change slide every 4 seconds
}

function resetCarouselTimer() {
    if (carouselInterval) {
        clearInterval(carouselInterval);
    }
    startCarouselAutoPlay();
}

function initCarousel() {
    const dotsContainer = document.getElementById('carouselDots');
    if (!dotsContainer) return;

    dotsContainer.innerHTML = '';
    for (let i = 0; i < totalSponsors; i++) {
        const dot = document.createElement('div');
        dot.className = `carousel-dot ${i === 0 ? 'active' : ''}`;
        dot.onclick = () => goToSponsor(i);
        dotsContainer.appendChild(dot);
    }

    // Start auto-play
    startCarouselAutoPlay();
}

// --- IMPORTADOR DE EXCEL DIRECTO (Reutilizable para futuras ediciones) ---
function normalizeCategoryName(raw) {
    const s = normalizeText(raw).replace(/\s+/g, ' ').trim();
    if (s.includes('4') && s.includes('fem')) return '4ª Femenina';
    if (s.includes('4') && s.includes('mix')) return '4ª Mixta';
    if (s.includes('4') && s.includes('masc')) return '4ª Masculina';
    if (s.includes('3') && s.includes('mix')) return '3ª Mixta';
    if (s.includes('3') && s.includes('masc')) return '3ª Masculina';
    if (s.includes('3') && s.includes('fem')) return '3ª Femenina';
    return String(raw || 'General').trim();
}

function toTitleCaseClean(str) {
    return String(str || '').trim().toLowerCase().replace(/(^|\s|\/)\S/g, l => l.toUpperCase());
}

function importTournamentFromExcel(file) {
    if (!file) return;
    if (typeof XLSX === 'undefined') {
        showToast('Librería Excel no cargada todavía. Inténtalo en unos segundos.', 'error');
        return;
    }
    if (typeof createAutoCheckpoint === 'function') {
        createAutoCheckpoint(`Antes de Importar Excel (${file.name})`);
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

            if (!rows || rows.length === 0) {
                showToast('El archivo Excel está vacío.', 'error');
                return;
            }

            // Detectar nombres de columnas flexibles (soporta FASE DE GRUPOS.xlsx: PAREJ | JUGADOR/A | CATEGORIA | GRUPO)
            const keys = Object.keys(rows[0]);
            const findCol = (patterns) => keys.find(k => patterns.some(p => normalizeText(k).includes(p)));

            const colPair = findCol(['parej', 'equipo', 'team']);
            const colPlayer = findCol(['jugador', 'nombre', 'player']);
            const colCat = findCol(['categ']);
            const colGroup = findCol(['grup', 'group']);

            if (!colCat || !colGroup || (!colPlayer && !colPair)) {
                showToast('No se reconocen las columnas (se esperan CATEGORIA, GRUPO y JUGADOR/A o PAREJA).', 'error', 6000);
                return;
            }

            // Agrupar filas por categoría -> grupo -> parejas
            const structure = {}; // { cat: { grp: Map(pairKey -> [players]) } }
            let pairAutoIdx = 1;

            rows.forEach(row => {
                const rawCat = String(row[colCat] || '').trim();
                const rawGrp = String(row[colGroup] || '').trim();
                const rawPlayer = colPlayer ? String(row[colPlayer] || '').trim() : '';
                const rawPair = colPair ? String(row[colPair] || '').trim() : '';

                if (!rawCat || !rawGrp || (!rawPlayer && !rawPair)) return;

                const cat = normalizeCategoryName(rawCat);
                const grp = rawGrp.replace(/^grupo\s*/i, '').trim().toUpperCase();

                if (!structure[cat]) structure[cat] = {};
                if (!structure[cat][grp]) structure[cat][grp] = new Map();

                if (colPlayer && colPair && rawPair) {
                    if (!structure[cat][grp].has(rawPair)) structure[cat][grp].set(rawPair, []);
                    structure[cat][grp].get(rawPair).push(toTitleCaseClean(rawPlayer));
                } else {
                    const name = toTitleCaseClean(rawPlayer || rawPair);
                    structure[cat][grp].set(`AUTO_${pairAutoIdx++}`, [name]);
                }
            });

            // Construir nuevo tournamentData con la misma lógica de cruces/horarios
            const newData = { matches: [], groups: [], categories: [], playoffs: [] };
            let totalTeams = 0;

            Object.entries(structure).forEach(([category, groupsObj]) => {
                if (!newData.categories.includes(category)) newData.categories.push(category);

                Object.entries(groupsObj).forEach(([groupName, pairsMap]) => {
                    if (!newData.groups.includes(groupName)) newData.groups.push(groupName);
                    const teams = Array.from(pairsMap.values()).map(arr => arr.join(' / '));
                    totalTeams += teams.length;

                    let startBase = "13:00";
                    let courts = ["Pista 1", "Pista 2"];
                    Object.keys(SCHEDULE_CONFIG).forEach(timeBlock => {
                        const cfg = SCHEDULE_CONFIG[timeBlock]?.find(c => c.cat === category && c.groups.includes(groupName));
                        if (cfg) {
                            startBase = timeBlock;
                            courts = cfg.courts;
                        }
                    });

                    // Round Robin genérico para 2, 3, 4, 5 o 6 parejas
                    let pairings = [];
                    const n = teams.length;
                    if (n === 4) {
                        pairings = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
                    } else if (n === 6) {
                        pairings = [[[0, 1], [2, 3], [4, 5]], [[0, 2], [1, 4], [3, 5]], [[0, 3], [1, 5], [2, 4]]];
                    } else if (n === 3) {
                        pairings = [[[0, 1]], [[1, 2]], [[0, 2]]];
                    } else if (n === 2) {
                        pairings = [[[0, 1]], [[0, 1]], [[0, 1]]];
                    } else {
                        for (let i = 0; i < n; i++) {
                            for (let j = i + 1; j < n; j++) {
                                pairings.push([[i, j]]);
                            }
                        }
                    }

                    pairings.forEach((roundPairs, roundIdx) => {
                        const time = addTime(startBase, roundIdx * 30);
                        roundPairs.forEach((pair, pairIdx) => {
                            if (teams[pair[0]] && teams[pair[1]]) {
                                newData.matches.push({
                                    id: newData.matches.length + 1,
                                    teamA: teams[pair[0]],
                                    teamB: teams[pair[1]],
                                    scoreA: null,
                                    scoreB: null,
                                    court: courts[pairIdx % courts.length] || "Pista ?",
                                    time: time,
                                    category: category,
                                    group: groupName,
                                    status: "pending",
                                    stage: "group"
                                });
                            }
                        });
                    });
                });

                // Añadir eliminatorias base para la categoría
                const numGroups = Object.keys(groupsObj).length;
                if (numGroups >= 3) {
                    for (let i = 1; i <= 4; i++) {
                        newData.matches.push({
                            id: 10000 + newData.matches.length,
                            matchName: `Cuartos ${i}`,
                            teamA: `TBD Q${i}A`, teamB: `TBD Q${i}B`,
                            scoreA: null, scoreB: null,
                            status: "pending", stage: "quarter",
                            category: category, time: "16:00", court: `Pista ${i}`
                        });
                    }
                }
                if (numGroups >= 2) {
                    for (let i = 1; i <= 2; i++) {
                        newData.matches.push({
                            id: 20000 + newData.matches.length,
                            matchName: `Semi ${i}`,
                            teamA: numGroups >= 3 ? `Ganador Cuartos ${i * 2 - 1}` : `TBD S${i}A`,
                            teamB: numGroups >= 3 ? `Ganador Cuartos ${i * 2}` : `TBD S${i}B`,
                            scoreA: null, scoreB: null,
                            status: "pending", stage: "semi",
                            category: category, time: "16:30", court: `Pista ${i}`
                        });
                    }
                }
                newData.matches.push({
                    id: 30000 + newData.matches.length,
                    matchName: "Final",
                    teamA: numGroups >= 2 ? "Ganador Semi 1" : "1º Grupo A",
                    teamB: numGroups >= 2 ? "Ganador Semi 2" : "2º Grupo A",
                    scoreA: null, scoreB: null,
                    status: "pending", stage: "final",
                    category: category, time: "17:00", court: "Pista 1"
                });
            });

            newData.groups = [...new Set(newData.groups)].sort();

            const summary = `Se han detectado:\n• ${newData.categories.length} categorías (${newData.categories.join(', ')})\n• ${totalTeams} parejas\n• ${newData.matches.length} partidos totales (grupos + eliminatorias)\n\n¿Deseas reemplazar el torneo actual y subirlo a la nube?`;
            if (!confirm(summary)) return;

            tournamentData = newData;
            activeAdminCat = newData.categories[0] || null;
            saveState().then(() => {
                showToast(`Torneo importado con éxito (${newData.matches.length} partidos)`, 'success', 5000);
                refreshAdminView();
            });
        } catch (err) {
            console.error('Error importando Excel:', err);
            showToast('Error al leer el Excel: ' + err.message, 'error', 6000);
        }
    };
    reader.readAsArrayBuffer(file);
}

// Global Exports
window.updateScore = updateScore;
window.toggleMatchStatus = toggleMatchStatus;
window.simularGrupos = simularGrupos;
window.resetTotalScores = resetTotalScores;
window.initAdmin = initAdmin;
window.refreshAdminView = refreshAdminView;
window.setAdminViewMode = setAdminViewMode;
window.undoLastAction = undoLastAction;
window.saveMatchAtomic = saveMatchAtomic;
window.importTournamentFromExcel = importTournamentFromExcel;
window.setMyFavoriteTeam = setMyFavoriteTeam;
window.clearMyFavoriteTeam = clearMyFavoriteTeam;
window.renderMyTeamBanner = renderMyTeamBanner;
window.editTeamName = editTeamName;
window.editMatchDetail = editMatchDetail;
window.forceSyncSchedule = forceSyncSchedule;
window.exportData = exportData;
window.saveMatchResult = saveMatchResult;
window.navigateToMatch = navigateToMatch;
window.renderTicker = renderTicker;
window.scrollSponsors = scrollSponsors;
window.goToSponsor = goToSponsor;
window.toggleLiveFeed = toggleLiveFeed;
window.renderLiveFeed = renderLiveFeed;
window.toggleScheduleEditor = toggleScheduleEditor;
window.renderSchedule = renderSchedule;
window.adminAddMatch = adminAddMatch;
window.adminEditMatch = adminEditMatch;
window.getStandings = getStandings;

function normalizeText(text) {
    return text ? text.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : "";
}

// Sincronización instantánea entre pestañas del mismo navegador/PC (Admin <-> Web <-> TV)
window.addEventListener('storage', (e) => {
    if (e.key === 'tournamentData' && e.newValue) {
        try {
            tournamentData = JSON.parse(e.newValue);
            refreshAllLiveViews();
        } catch (_) {}
    }
});

// Ensure init is exported
window.init = init;

// Helper global for init (if standalone)
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        if (typeof init === 'function') init();
        if (typeof initAdmin === 'function' && window.location.pathname.includes('admin.html')) {
            initAdmin();
            updateUndoButtonUI();
            // Soporte de teclado (Flechas Izquierda/Derecha) para todas las pestañas del Admin
            document.addEventListener('keydown', (ev) => {
                if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
                const tabEl = ev.target && ev.target.closest ? ev.target.closest('[role="tab"]') : null;
                if (!tabEl) return;
                const tabList = tabEl.closest('[role="tablist"]');
                if (!tabList) return;
                const tabs = Array.from(tabList.querySelectorAll('[role="tab"]:not([disabled])'));
                if (tabs.length < 2) return;
                const idx = tabs.indexOf(tabEl);
                if (idx === -1) return;
                ev.preventDefault();
                const nextIdx = ev.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
                tabs[nextIdx].focus();
                tabs[nextIdx].click();
            });
        }
        syncWithFirebase();
    });
}

/**
 * EXPORTACIÓN DE BACKUP LOCAL
 * Genera un archivo JSON con todos los datos del torneo
 */
/**
 * EXPORTACIÓN DE BACKUP LOCAL (EXCEL)
 * Genera un archivo XLSX con múltiples hojas
 */
function exportBackup() {
    if (!tournamentData) {
        alert("❌ No hay datos para exportar");
        return;
    }

    if (typeof XLSX === 'undefined') {
        alert("⚠️ Librería Excel no cargada. Inténtalo de nuevo en 5 segundos.");
        return;
    }

    try {
        // 1. Preparar datos para Excel
        const matchesData = tournamentData.matches.map(m => ({
            ID: m.id,
            Categoria: m.category,
            Grupo: m.group,
            Equipo_A: m.teamA,
            Equipo_B: m.teamB,
            Score_A: m.scoreA,
            Score_B: m.scoreB,
            Estado: m.status,
            Hora: m.time,
            Pista: m.court
        }));

        // Clasificación (simplificada)
        let standingsData = [];
        tournamentData.categories.forEach(cat => {
            const groups = [...new Set(tournamentData.matches.filter(m => m.category === cat).map(m => m.group))];
            groups.forEach(grp => {
                const std = getStandings(cat, grp);
                std.forEach((s, idx) => {
                    standingsData.push({
                        Categoria: cat,
                        Grupo: grp,
                        Posicion: idx + 1,
                        Equipo: s.name,
                        Puntos: s.points,
                        Jugados: s.played,
                        Ganados: s.won,
                        Diferencia: s.diff
                    });
                });
            });
        });

        // 2. Crear Libro de Excel
        const wb = XLSX.utils.book_new();

        // Hoja 1: Partidos
        const wsMatches = XLSX.utils.json_to_sheet(matchesData);
        XLSX.utils.book_append_sheet(wb, wsMatches, "Partidos");

        // Hoja 2: Clasificación
        const wsStandings = XLSX.utils.json_to_sheet(standingsData);
        XLSX.utils.book_append_sheet(wb, wsStandings, "Clasificación");

        // Hoja 3: RAW (Backup puro JSON)
        const wsRaw = XLSX.utils.json_to_sheet([{ json: JSON.stringify(tournamentData) }]);
        XLSX.utils.book_append_sheet(wb, wsRaw, "RAW_DATA");

        // 3. Generar archivo y descargar
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10);
        const timeStr = now.toTimeString().slice(0, 5).replace(':', '-');
        const filename = `SOMOSPADEL_MASTER_${dateStr}_${timeStr}.xlsx`;

        XLSX.writeFile(wb, filename);

        console.log(`✅ Backup Excel exportado: ${filename}`);
    } catch (e) {
        console.error("Error exportando Excel:", e);
        alert("❌ Error al generar el Excel: " + e.message);
    }
}
// --- TICKER COLAPSABLE, PWA INSTALL & COMPARTIR RESULTADO PNG ---
function toggleTickerCollapse() {
    const ticker = document.getElementById('results-ticker');
    const btn = document.getElementById('ticker-toggle-btn');
    if (!ticker) return;
    const collapsed = ticker.classList.toggle('ticker-collapsed');
    if (btn) {
        btn.innerHTML = collapsed ? '<i class="fas fa-chevron-up"></i>' : '<i class="fas fa-chevron-down"></i>';
    }
    localStorage.setItem('somospadel_ticker_collapsed', collapsed ? '1' : '0');
}

function initPwaInstallPrompt() {
    const banner = document.getElementById('pwa-install-banner');
    const installBtn = document.getElementById('pwa-install-btn');
    const dismissBtn = document.getElementById('pwa-dismiss-btn');
    const subtitle = document.getElementById('pwa-banner-subtitle');
    if (!banner) return;

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone || sessionStorage.getItem('pwa_banner_dismissed')) return;

    let deferredPrompt = null;

    if (dismissBtn) {
        dismissBtn.addEventListener('click', () => {
            banner.style.display = 'none';
            sessionStorage.setItem('pwa_banner_dismissed', '1');
        });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        banner.style.display = 'flex';
    });

    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                await deferredPrompt.userChoice;
                deferredPrompt = null;
                banner.style.display = 'none';
            } else {
                showToast('En iPhone/iPad pulsa Compartir (⬆) y elige "Añadir a pantalla de inicio"', 'info', 6000);
            }
        });
    }

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos && !isStandalone) {
        if (subtitle) subtitle.textContent = 'Pulsa Compartir y "Añadir a pantalla de inicio"';
        if (installBtn) installBtn.innerHTML = '<i class="fas fa-plus-square"></i> Cómo instalar';
        banner.style.display = 'flex';
    }
}

function loadCanvasImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

const ALL_SPONSOR_LOGOS_FALLBACK = [
    'logos-colaboradores/babolat.webp',
    'logos-colaboradores/delta-restaurant.webp',
    'logos-colaboradores/dori-dori-lobrador.png',
    'logos-colaboradores/electrolit.webp',
    'logos-colaboradores/impro-show.jpg',
    'logos-colaboradores/kiromasalva.webp',
    'logos-colaboradores/la-dormilona-brand.webp',
    'logos-colaboradores/lensa.jpg',
    'logos-colaboradores/lit.avif',
    'logos-colaboradores/padel-barcelona-el-prat.png',
    'logos-colaboradores/sanytol.png',
    'logos-colaboradores/sevenkarbon-padel.webp',
    'logos-colaboradores/somos-padel-barcelona.jpg'
];

async function drawWhatsAppQrBannerOnCanvas(ctx, width, yTop) {
    const qrImg = await loadCanvasImage('qr-whatsapp-grupo.png');
    if (!qrImg) return;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(120, yTop, width - 240, 150, 26);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // QR a la izquierda
    ctx.drawImage(qrImg, 148, yTop + 13, 124, 124);

    // Texto a la derecha
    ctx.textAlign = 'left';
    ctx.fillStyle = '#15803d';
    ctx.font = '900 26px Outfit, sans-serif';
    ctx.fillText('ÚNETE AL GRUPO DE WHATSAPP', 295, yTop + 62);

    ctx.fillStyle = '#475569';
    ctx.font = '700 23px Outfit, sans-serif';
    ctx.fillText('Escanea el QR para seguir resultados y próximos', 295, yTop + 98);
    ctx.fillText('torneos de @somospadelbarcelona_', 295, yTop + 128);
    ctx.textAlign = 'center';
}

async function drawSponsorsFooterOnCanvas(ctx, width, yTop) {
    const allColabs = typeof getCollaboratorsList === 'function' ? getCollaboratorsList(false) : [];
    const fromColabs = allColabs.map(c => c && c.logo).filter(Boolean);
    const sponsorFiles = [...new Set([...fromColabs, ...ALL_SPONSOR_LOGOS_FALLBACK])];
    const imgs = (await Promise.all(sponsorFiles.map(loadCanvasImage))).filter(Boolean);
    if (!imgs.length) return;

    const boxH = imgs.length > 7 ? 200 : 120;
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(50, yTop, width - 100, boxH, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const rows = imgs.length > 7
        ? [imgs.slice(0, Math.ceil(imgs.length / 2)), imgs.slice(Math.ceil(imgs.length / 2))]
        : [imgs];

    const rowH = boxH / rows.length;
    rows.forEach((rowImgs, rIdx) => {
        const innerW = width - 140;
        const slotW = innerW / rowImgs.length;
        rowImgs.forEach((img, idx) => {
            const maxW = slotW - 18;
            const maxH = rowH - 22;
            const ratio = Math.min(maxW / img.width, maxH / img.height);
            const drawW = img.width * ratio;
            const drawH = img.height * ratio;
            const x = 70 + idx * slotW + (slotW - drawW) / 2;
            const y = yTop + rIdx * rowH + (rowH - drawH) / 2;
            ctx.drawImage(img, x, y, drawW, drawH);
        });
    });
}

async function shareOrDownloadCanvas(canvas, filename, title, text, toastMsg) {
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    const file = new File([blob], filename, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title, text, files: [file] });
    } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(url);
        showToast(toastMsg, 'success');
    }
}

async function shareMatchCard(matchId) {
    const match = (tournamentData?.matches || []).find(m => m.id === matchId);
    if (!match) return;

    try {
        // Formato Vertical 9:16 (1080x1920) listo para Instagram Stories y WhatsApp Status
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext('2d');

        // Fondo blanco editorial PRO
        const grad = ctx.createLinearGradient(0, 0, 0, 1920);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#f8fafc');
        grad.addColorStop(1, '#f1f5f9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1920);

        // Cabecera superior de marca (bicolor pro)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 1080, 18);
        ctx.fillStyle = '#ccff00';
        ctx.fillRect(0, 18, 1080, 10);

        // Logo oficial con sombra suave
        const logo = await loadCanvasImage('logo-somospadel-bcn.png');
        if (logo) {
            ctx.save();
            ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
            ctx.shadowBlur = 24;
            ctx.shadowOffsetY = 8;
            ctx.beginPath();
            ctx.arc(540, 175, 88, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(540, 175, 84, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(logo, 456, 91, 168, 168);
            ctx.restore();

            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(540, 175, 86, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = '#0f172a';
        ctx.font = '900 48px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('5º OPEN SOMOSPÁDEL BCN', 540, 335);

        // Pill de categoría y fase
        const stageTxt = match.stage && match.stage !== 'group'
            ? (match.matchName || match.stage.toUpperCase())
            : `GRUPO ${match.group || ''}`;
        const catLabel = `${match.category.toUpperCase()}  ·  ${stageTxt}`;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(190, 370, 700, 68, 34);
        ctx.fill();
        ctx.fillStyle = '#ccff00';
        ctx.font = '800 30px Outfit, sans-serif';
        ctx.fillText(catLabel, 540, 415);

        // Tarjeta central blanca con sombra elegante
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
        ctx.shadowBlur = 36;
        ctx.shadowOffsetY = 14;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(70, 495, 940, 690, 36);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Barra superior de la tarjeta
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(72, 497, 936, 86, [34, 34, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(72, 583);
        ctx.lineTo(1008, 583);
        ctx.stroke();

        const sA = parseInt(match.scoreA) || 0;
        const sB = parseInt(match.scoreB) || 0;
        const winA = sA > sB;
        const winB = sB > sA;

        ctx.textAlign = 'center';
        ctx.fillStyle = '#64748b';
        ctx.font = '800 26px Outfit, sans-serif';
        ctx.fillText('RESULTADO OFICIAL', 540, 550);

        // Equipo A
        ctx.textAlign = 'left';
        ctx.fillStyle = winA ? '#0f172a' : '#475569';
        ctx.font = (winA ? '900 ' : '700 ') + '44px Outfit, sans-serif';
        ctx.fillText((winA ? '🏆 ' : '') + match.teamA.slice(0, 25), 120, 745);

        ctx.textAlign = 'right';
        ctx.font = '900 128px Outfit, sans-serif';
        ctx.fillStyle = winA ? '#0f172a' : '#94a3b8';
        ctx.fillText(String(sA), 955, 775);

        // Separador fino
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(120, 865);
        ctx.lineTo(960, 865);
        ctx.stroke();

        // Equipo B
        ctx.textAlign = 'left';
        ctx.fillStyle = winB ? '#0f172a' : '#475569';
        ctx.font = (winB ? '900 ' : '700 ') + '44px Outfit, sans-serif';
        ctx.fillText((winB ? '🏆 ' : '') + match.teamB.slice(0, 25), 120, 1030);

        ctx.textAlign = 'right';
        ctx.font = '900 128px Outfit, sans-serif';
        ctx.fillStyle = winB ? '#0f172a' : '#94a3b8';
        ctx.fillText(String(sB), 955, 1060);

        // Info pista y hora
        ctx.textAlign = 'center';
        ctx.fillStyle = '#334155';
        ctx.font = '800 32px Outfit, sans-serif';
        ctx.fillText(`📍 ${match.court || 'Pista'}   ·   🕒 ${match.time || ''}`, 540, 1265);

        ctx.fillStyle = '#64748b';
        ctx.font = '700 28px Outfit, sans-serif';
        ctx.fillText('@somospadelbarcelona_  ·  #SomosPadelBCN', 540, 1325);

        // QR Grupo de WhatsApp
        await drawWhatsAppQrBannerOnCanvas(ctx, 1080, 1370);

        // Franja de patrocinadores en la parte inferior
        ctx.fillStyle = '#64748b';
        ctx.font = '800 22px Outfit, sans-serif';
        ctx.fillText('COLABORADORES Y PATROCINADORES OFICIALES', 540, 1575);
        await drawSponsorsFooterOnCanvas(ctx, 1080, 1600);

        await shareOrDownloadCanvas(
            canvas,
            `somospadel_story_${match.id}.png`,
            `Resultado 5º OPEN SOMOSPÁDEL BCN - ${match.category}`,
            `${match.teamA} ${sA} - ${sB} ${match.teamB} (${match.category})`,
            'Tarjeta Stories 9:16 descargada (lista para Instagram / WhatsApp)'
        );
    } catch (err) {
        if (err && err.name !== 'AbortError') {
            console.error('Error compartiendo tarjeta:', err);
            showToast('No se pudo generar la tarjeta para compartir', 'error');
        }
    }
}

async function shareChampionCard(category) {
    const finalMatch = (tournamentData?.matches || []).find(
        m => m.category === category && m.stage === 'final' && m.status === 'finished'
    );
    if (!finalMatch) {
        showToast('La Gran Final de esta categoría aún no ha terminado.', 'warning');
        return;
    }

    const sA = parseInt(finalMatch.scoreA) || 0;
    const sB = parseInt(finalMatch.scoreB) || 0;
    const champion = sA >= sB ? finalMatch.teamA : finalMatch.teamB;
    const runnerUp = sA >= sB ? finalMatch.teamB : finalMatch.teamA;
    const scoreText = `${Math.max(sA, sB)} - ${Math.min(sA, sB)}`;

    try {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext('2d');

        // Fondo blanco editorial PRO para Campeones
        const grad = ctx.createLinearGradient(0, 0, 0, 1920);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#f8fafc');
        grad.addColorStop(1, '#f1f5f9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1920);

        // Doble franja superior de marca (negro + dorado)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 1080, 18);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(0, 18, 1080, 10);

        const logo = await loadCanvasImage('logo-somospadel-bcn.png');
        if (logo) {
            ctx.save();
            ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
            ctx.shadowBlur = 24;
            ctx.shadowOffsetY = 8;
            ctx.beginPath();
            ctx.arc(540, 175, 88, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(540, 175, 84, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(logo, 456, 91, 168, 168);
            ctx.restore();

            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(540, 175, 86, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#64748b';
        ctx.font = '800 32px Outfit, sans-serif';
        ctx.fillText('5º OPEN SOMOSPÁDEL BCN', 540, 325);

        // Trofeo
        ctx.font = '900 116px Outfit, sans-serif';
        ctx.fillText('🏆', 540, 475);

        const isFemenina = /fem/i.test(category || '');
        const champTitle = isFemenina ? '¡CAMPEONAS!' : '¡CAMPEONES!';
        const runnerUpLabel = isFemenina ? 'SUBCAMPEONAS' : 'SUBCAMPEONES';

        // Título ¡CAMPEONES! / ¡CAMPEONAS!
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 84px Outfit, sans-serif';
        ctx.fillText(champTitle, 540, 585);

        // Pill Categoría
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(290, 620, 500, 68, 34);
        ctx.fill();
        ctx.fillStyle = '#ccff00';
        ctx.font = '900 34px Outfit, sans-serif';
        ctx.fillText(category.toUpperCase(), 540, 666);

        // Tarjeta Campeones (blanca con borde dorado y sombra)
        ctx.save();
        ctx.shadowColor = 'rgba(245, 158, 11, 0.18)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(70, 745, 940, 260, 34);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#b45309';
        ctx.font = '800 28px Outfit, sans-serif';
        ctx.fillText('PAREJA CAMPEONA', 540, 825);

        ctx.fillStyle = '#0f172a';
        ctx.font = '900 54px Outfit, sans-serif';
        ctx.fillText(champion.slice(0, 28), 540, 920);

        // Marcador Final en píldora pro
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(355, 1055, 370, 112, 56);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#ccff00';
        ctx.font = '900 72px Outfit, sans-serif';
        ctx.fillText(scoreText, 540, 1136);

        // Tarjeta Subcampeones
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(120, 1220, 840, 175, 28);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#64748b';
        ctx.font = '800 24px Outfit, sans-serif';
        ctx.fillText(runnerUpLabel, 540, 1280);

        ctx.fillStyle = '#1e293b';
        ctx.font = '800 40px Outfit, sans-serif';
        ctx.fillText(runnerUp.slice(0, 30), 540, 1348);

        ctx.fillStyle = '#64748b';
        ctx.font = '700 28px Outfit, sans-serif';
        ctx.fillText('@somospadelbarcelona_  ·  #SomosPadelBCN', 540, 1440);

        // QR Grupo de WhatsApp
        await drawWhatsAppQrBannerOnCanvas(ctx, 1080, 1475);

        ctx.fillStyle = '#64748b';
        ctx.font = '800 22px Outfit, sans-serif';
        ctx.fillText('COLABORADORES Y PATROCINADORES OFICIALES', 540, 1665);
        await drawSponsorsFooterOnCanvas(ctx, 1080, 1690);

        await shareOrDownloadCanvas(
            canvas,
            `somospadel_${isFemenina ? 'campeonas' : 'campeones'}_${category.replace(/\s+/g, '_')}.png`,
            `${isFemenina ? '¡Campeonas' : '¡Campeones'} ${category} - 5º OPEN SOMOSPÁDEL BCN!`,
            `🏆 ${isFemenina ? 'Campeonas' : 'Campeones'} ${category}: ${champion} (${scoreText} vs ${runnerUp})`,
            `Tarjeta de ${isFemenina ? 'Campeonas' : 'Campeones'} 9:16 descargada`
        );
    } catch (err) {
        if (err && err.name !== 'AbortError') {
            console.error('Error generando tarjeta campeones:', err);
            showToast('No se pudo generar la tarjeta de campeones', 'error');
        }
    }
}

// --- CONTROL DE EVENTO EN DIRECTO (Cronómetro TV, Avisos Pista, WhatsApp, +10m) ---
let adminTimerState = null;

function pushEventTimer(state) {
    adminTimerState = state;
    renderAdminTimerDisplay();
    if (window.isFirebaseActive && window.db) {
        window.db.ref(FIREBASE_EVENT_ROOT).update({ ts: Date.now(), timer: state }).catch(err => {
            console.error('Error sincronizando cronómetro TV:', err);
        });
    }
}

function startEventTimer(minutes) {
    const durationMs = (minutes || 25) * 60 * 1000;
    pushEventTimer({
        status: 'running',
        durationMs,
        endAt: Date.now() + durationMs,
        remainingMs: durationMs
    });
    showToast(`Cronómetro de ${minutes} min iniciado en TV`, 'success', 2500);
}

function togglePauseEventTimer() {
    if (!adminTimerState || adminTimerState.status === 'stopped') {
        showToast('Inicia primero un turno de 25m o 30m', 'info', 2000);
        return;
    }
    if (adminTimerState.status === 'running') {
        const rem = Math.max(0, (adminTimerState.endAt || Date.now()) - Date.now());
        pushEventTimer({ ...adminTimerState, status: 'paused', remainingMs: rem });
        showToast('Cronómetro pausado', 'warning', 2000);
    } else {
        const rem = adminTimerState.remainingMs || 0;
        pushEventTimer({ ...adminTimerState, status: 'running', endAt: Date.now() + rem });
        showToast('Cronómetro reanudado', 'success', 2000);
    }
}

function stopEventTimer() {
    pushEventTimer({ status: 'stopped', remainingMs: 0, endAt: 0 });
    showToast('Cronómetro detenido y ocultado en TV', 'info', 2000);
}

function renderAdminTimerDisplay() {
    const el = document.getElementById('admin-timer-display');
    if (!el) return;
    if (!adminTimerState || adminTimerState.status === 'stopped') {
        el.textContent = '25:00';
        return;
    }
    let remSec = 0;
    if (adminTimerState.status === 'running') {
        remSec = Math.max(0, Math.ceil((adminTimerState.endAt - Date.now()) / 1000));
    } else {
        remSec = Math.max(0, Math.ceil((adminTimerState.remainingMs || 0) / 1000));
    }
    const m = Math.floor(remSec / 60).toString().padStart(2, '0');
    const s = (remSec % 60).toString().padStart(2, '0');
    el.textContent = remSec === 0 && adminTimerState.status === 'running' ? 'FIN' : `${m}:${s}`;
}
setInterval(renderAdminTimerDisplay, 500);

function sendTvAnnouncement() {
    const text = prompt('Escribe el aviso para mostrar en grande en la TV de la Carpa Central:\nEj: ATENCIÓN PISTA 5 — Sonia/Cristina vs Marta/Carla');
    if (!text || !text.trim()) return;
    const ann = { text: text.trim(), ts: Date.now() };
    pushLocalTvSync({ announcement: ann });
    if (window.isFirebaseActive && window.db) {
        window.db.ref(FIREBASE_EVENT_ROOT).update({
            ts: ann.ts,
            announcement: ann
        }).then(() => showToast('Aviso publicado en la TV', 'success', 2500))
          .catch(() => showToast('Aviso enviado en local (sin conexión a Firebase)', 'warning', 2500));
    } else {
        showToast('Aviso enviado a la TV en modo local', 'success', 2500);
    }
}

function clearTvAnnouncement() {
    if (typeof clearTvShowBanner === 'function') {
        clearTvShowBanner();
        return;
    }
    if (window.isFirebaseActive && window.db) {
        window.db.ref(FIREBASE_EVENT_ROOT).update({ ts: Date.now(), announcement: null })
            .then(() => showToast('Aviso retirado de la TV', 'info', 2000));
    }
}

function copyNextTurnWhatsApp() {
    const pending = (tournamentData?.matches || [])
        .filter(m => m.status === 'pending' && m.time && m.time !== 'TBD')
        .sort((a, b) => a.time.localeCompare(b.time));

    if (!pending.length) {
        showToast('No quedan partidos pendientes para anunciar.', 'info');
        return;
    }

    const nextTime = pending[0].time;
    const turnMatches = pending
        .filter(m => m.time === nextTime)
        .sort((a, b) => (parseInt((a.court || '').replace(/\D/g, '')) || 99) - (parseInt((b.court || '').replace(/\D/g, '')) || 99));

    const lines = [
        `🎾 *5º OPEN SOMOSPÁDEL BCN — PRÓXIMO TURNO (${nextTime})*`,
        `Por favor, id acercándoos a vuestra pista 👇`,
        ``
    ];
    turnMatches.forEach(m => {
        const tag = m.stage && m.stage !== 'group' ? (m.matchName || m.stage.toUpperCase()) : `G.${m.group}`;
        lines.push(`📍 *${m.court}* (${m.category} · ${tag})`);
        lines.push(`   ${m.teamA} *vs* ${m.teamB}`);
    });
    lines.push(``);
    lines.push(`📲 Resultados en directo: https://somospadelbarcelona.github.io/somospadelbarcelona/`);

    const msg = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg)
            .then(() => showToast(`Turno ${nextTime} (${turnMatches.length} partidos) copiado para WhatsApp`, 'success', 3500))
            .catch(() => prompt('Copia este mensaje para WhatsApp:', msg));
    } else {
        prompt('Copia este mensaje para WhatsApp:', msg);
    }
}

function delayCourtMatches(courtName, mins) {
    const pending = (tournamentData?.matches || []).filter(
        m => m.court === courtName && m.status === 'pending' && m.time && m.time.includes(':')
    );
    if (!pending.length) {
        showToast(`No hay partidos pendientes en ${courtName}`, 'info', 2200);
        return;
    }
    if (!confirm(`¿Retrasar +${mins} min los ${pending.length} partidos pendientes de ${courtName}?`)) return;
    pending.forEach(m => {
        m.time = addTime(m.time, mins);
    });
    saveState().then(() => {
        showToast(`${courtName} desplazada +${mins} min (${pending.length} partidos)`, 'success', 3000);
        refreshAdminView();
    });
}

// --- CRONÓMETRO Y AVISOS DE CARPA CENTRAL EN EL MÓVIL DEL JUGADOR ---
let playerTimerState = null;

function renderPlayerTimerBar() {
    const bar = document.getElementById('player-turn-timer-bar');
    const val = document.getElementById('player-turn-timer-val');
    if (!bar || !val) return;
    if (!playerTimerState || playerTimerState.status === 'stopped') {
        bar.style.display = 'none';
        return;
    }
    // Ocultar automáticamente si el reloj lleva más de 10 min acabado (evita que quede fijo)
    if (playerTimerState.status === 'running' && playerTimerState.endAt && (Date.now() - playerTimerState.endAt) > 10 * 60 * 1000) {
        bar.style.display = 'none';
        return;
    }
    bar.style.display = 'flex';
    let remSec = 0;
    if (playerTimerState.status === 'running' && playerTimerState.endAt) {
        remSec = Math.max(0, Math.ceil((playerTimerState.endAt - Date.now()) / 1000));
    } else if (playerTimerState.status === 'paused') {
        remSec = Math.max(0, Math.ceil((playerTimerState.remainingMs || 0) / 1000));
    }
    bar.classList.toggle('is-warning', remSec <= 120 && remSec > 0);
    bar.classList.toggle('is-ended', remSec === 0 && playerTimerState.status === 'running');
    if (remSec === 0 && playerTimerState.status === 'running') {
        val.textContent = '¡FIN DE TIEMPO!';
    } else {
        const m = Math.floor(remSec / 60).toString().padStart(2, '0');
        const s = (remSec % 60).toString().padStart(2, '0');
        val.textContent = (playerTimerState.status === 'paused' ? '⏸ ' : '') + `${m}:${s}`;
    }
}
setInterval(renderPlayerTimerBar, 500);

window.toggleMobileMenu = toggleMobileMenu;
window.closeMobileMenu = closeMobileMenu;
window.renderPlayerHub = renderPlayerHub;
window.filterHubTeams = filterHubTeams;
window.goToMyGroup = goToMyGroup;
window.goToMyPlayoffs = goToMyPlayoffs;
window.shareMyTournamentLink = shareMyTournamentLink;
window.toggleTickerCollapse = toggleTickerCollapse;
window.shareMatchCard = shareMatchCard;
window.shareChampionCard = shareChampionCard;
window.switchDashboardTab = switchDashboardTab;

// --- SELECTOR DE IDIOMA ES / CAT (CASTELLANO Y CATALÁN INTEGRAL) ---
const APP_I18N = {
    es: {
        stat_played: 'Jugados',
        stat_live: 'En Juego',
        stat_pending: 'Pendientes',
        nav_home: 'Inicio',
        nav_standings: 'Clasificación',
        nav_standings_short: 'Clasificación',
        nav_matches: 'Partidos',
        nav_schedule: 'Programación',
        nav_schedule_short: 'Resultados',
        nav_playoffs: 'Eliminatorias',
        nav_playoffs_short: 'Eliminatorias',
        nav_stats: 'Estadísticas',
        nav_stats_short: 'Stats',
        nav_rules: 'Normativa',
        nav_menu: 'Más',
        timer_label: 'RELOJ GENERAL DE PISTAS:',
        oracle_disclaimer: 'Predicción orientativa solo por diversión · ¡Los partidos se ganan en pista!'
    },
    ca: {
        stat_played: 'Jugats',
        stat_live: 'En Joc',
        stat_pending: 'Pendents',
        nav_home: 'Inici',
        nav_standings: 'Classificació',
        nav_standings_short: 'Classificació',
        nav_matches: 'Partits',
        nav_schedule: 'Programació',
        nav_schedule_short: 'Resultats',
        nav_playoffs: 'Eliminatòries',
        nav_playoffs_short: 'Eliminatòries',
        nav_stats: 'Estadístiques',
        nav_stats_short: 'Stats',
        nav_rules: 'Normativa',
        nav_menu: 'Més',
        timer_label: 'RELLOTGE GENERAL DE PISTES:',
        oracle_disclaimer: 'Predicció orientativa només per diversió · Els partits es guanyen a pista!'
    }
};

// Reemplazos ordenados de frases más largas a más cortas (solo texto visible, sin tocar datos internos)
const CA_PHRASE_REPLACEMENTS = [
    // Normativa Oficial (frases largas primero para evitar reemplazos parciales)
    ['Reglamento Oficial, Protocolos Deportivos y Estándares de Competición · Somospadel Barcelona', 'Reglament Oficial, Protocols Esportius i Estàndards de Competició · Somospadel Barcelona'],
    ['Descargar Normativa en PDF', 'Descarregar Normativa en PDF'],
    ['Centro de Descargas PDF', 'Centre de Descàrregues PDF'],
    ['Descargar PDF del Torneo', 'Descarregar PDF del Torneig'],
    ['Descargar Informe PDF', 'Descarregar Informe PDF'],
    ['5º OPEN SOMOSPÁDEL BCN · Documento oficial', '5è OPEN SOMOSPÀDEL BCN · Document oficial'],
    ['Todas las categorías', 'Totes les categories'],
    ['Secciones a incluir', 'Seccions a incloure'],
    ['Solo Normativa', 'Només Normativa'],
    ['Generar PDF', 'Generar PDF'],
    ['Máximo 3 minutos previos al inicio del primer partido en pista para garantizar la puntualidad de los turnos.', 'Màxim 3 minuts previs a l\'inici del primer partit a pista per garantir la puntualitat dels torns.'],
    ['previos al inicio del primer partido en pista para garantizar la puntualidad de los turnos.', 'previs a l\'inici del primer partit a pista per garantir la puntualitat dels torns.'],
    ['Todos los juegos se deciden mediante', 'Tots els jocs es decideixen mitjançant'],
    ['La pareja restadora elige el lado del resto (en categoría mixta, saca jugador al jugador del mismo sexo si así lo acuerda la organización).', 'La parella restadora tria el costat del resta (en categoria mixta, serveix jugador al jugador del mateix sexe si així ho acorda l\'organització).'],
    ['Los partidos de fase de grupos se disputan a', 'Els partits de fase de grups es disputen a'],
    ['Al sonar la bocina, el juego en curso', 'En sonar la botzina, el joc en curs'],
    ['si el marcador está empatado a juegos (ej. 3-3), el punto en curso (o un punto decisivo si aún no había comenzado) determinará el ganador del partido.', 'si el marcador està empatat a jocs (ex. 3-3), el punt en curs (o un punt decisiu si encara no havia començat) determinarà el guanyador del partit.'],
    ['Los jugadores deberán estar en la zona de pistas antes de su turno. Pasados', 'Els jugadors hauran d\'estar a la zona de pistes abans del seu torn. Passats'],
    ['5 minutos de cortesía', '5 minuts de cortesia'],
    ['desde el aviso por megafonía sin presentarse la pareja, se aplicará', 'des de l\'avís per megafonia sense presentar-se la parella, s\'aplicarà'],
    ['(partido perdido).', '(partit perdut).'],
    ['En caso de lesión durante un partido, la pareja dispondrá de un máximo de', 'En cas de lesió durant un partit, la parella disposarà d\'un màxim de'],
    ['de atención. Si no puede continuar, se dará el partido por finalizado adjudicando la victoria a la pareja rival.', 'd\'atenció. Si no pot continuar, es donarà el partit per finalitzat adjudicant la victòria a la parella rival.'],
    ['Solo se permitirán sustituciones por lesión justificada antes del inicio de la fase eliminatoria y siempre con autorización expresa de la Dirección del Torneo (jugador de nivel equivalente o inferior).', 'Només es permetran substitucions per lesió justificada abans de l\'inici de la fase eliminatòria i sempre amb autorització expressa de la Direcció del Torneig (jugador de nivell equivalent o inferior).'],
    ['Mejor diferencia general de juegos en el grupo (Juegos a favor − Juegos en contra).', 'Millor diferència general de jocs al grup (Jocs a favor − Jocs en contra).'],
    ['Ganador del duelo directo (o mini-tabla exclusiva entre las parejas implicadas si empatan 3 o más).', 'Guanyador del duel directe (o mini-taula exclusiva entre les parelles implicades si empaten 3 o més).'],
    ['Mayor número total de juegos ganados (GF) en la fase de grupos.', 'Major nombre total de jocs guanyats (GF) a la fase de grups.'],
    ['Únicamente si persiste empate técnico absoluto en los cuatro criterios anteriores.', 'Únicament si persisteix empat tècnic absolut en els quatre criteris anteriors.'],
    ['Acceden a cuartos/semifinales las mejores parejas de cada grupo según la clasificación oficial publicada en la app y en carpa central.', 'Accedeixen a quarts/semifinals les millors parelles de cada grup segons la classificació oficial publicada a l\'app i a la carpa central.'],
    ['Cuartos y Semifinales', 'Quarts i Semifinals'],
    ['se disputan a', 'es disputen a'],
    ['y la Final a', 'i la Final a'],
    ['1 set o 40 minutos', '1 set o 40 minuts'],
    ['En fase eliminatoria no existe el empate: en caso de igualdad al finalizar el tiempo o el set, se disputará un', 'En fase eliminatòria no existeix l\'empat: en cas d\'igualtat en finalitzar el temps o el set, es disputarà un'],
    ['tie-break decisivo', 'tie-break decisiu'],
    ['(o punto de oro según indique la Dirección del Torneo en pista).', '(o punt d\'or segons indiqui la Direcció del Torneig a pista).'],
    ['Se habilitarán unas pistas —que se avisarán a través de la app— para que quien quiera pueda seguir jugando una vez quede eliminado.', 'S\'habilitaran unes pistes —que s\'avisaran a través de l\'app— perquè qui vulgui pugui continuar jugant un cop quedi eliminat.'],
    ['Los partidos se rigen por autoarbitraje y máxima deportividad. Ante cualquier duda razonable en una bola dudosa,', 'Els partits es regeixen per autoarbitratge i màxima esportivitat. Davant qualsevol dubte raonable en una pilota dubtosa,'],
    ['se repite el punto sin discusión.', 'es repeteix el punt sense discussió.'],
    ['Al finalizar el partido, la', 'En finalitzar el partit, la'],
    ['pareja ganadora', 'parella guanyadora'],
    ['debe comunicar inmediatamente el marcador en la carpa central y verificar que aparezca correctamente en la app.', 'ha de comunicar immediatament el marcador a la carpa central i verificar que aparegui correctament a l\'app.'],
    ['Los turnos y sorteos se anuncian por megafonía y WhatsApp. Cualquier conducta antideportiva grave podrá ser sancionada por la organización incluso con la descalificación.', 'Els torns i sorteigs s\'anuncien per megafonia i WhatsApp. Qualsevol conducta antiesportiva greu podrà ser sancionada per l\'organització fins i tot amb la desqualificació.'],
    ['La organización se reserva el derecho de modificar horarios, pistas o formato por causas de fuerza mayor (climatología o incidencias). La decisión del Director del Torneo será', 'L\'organització es reserva el dret de modificar horaris, pistes o format per causes de força major (climatologia o incidències). La decisió del Director del Torneig serà'],
    ['definitiva e inapelable.', 'definitiva i inapel·lable.'],
    ['Los participantes otorgan su consentimiento y autorización a', 'Els participants atorguen el seu consentiment i autorització a'],
    ['para captar y publicar fotografías y vídeos del evento en sus redes sociales y medios oficiales.', 'per captar i publicar fotografies i vídeos de l\'esdeveniment a les seves xarxes socials i mitjans oficials.'],
    ['Cada participante declara encontrarse en condiciones físicas aptas para la práctica deportiva y se hace responsable de sus pertenencias en el recinto.', 'Cada participant declara trobar-se en condicions físiques aptes per a la pràctica esportiva i es fa responsable de les seves pertinences al recinte.'],
    ['La organización proporciona botes de bolas nuevas oficiales para el desarrollo del torneo.', 'L\'organització proporciona pots de pilotes noves oficials per al desenvolupament del torneig.'],
    ['Agua disponible para todos los jugadores durante toda la jornada del torneo.', 'Aigua disponible per a tots els jugadors durant tota la jornada del torneig.'],
    ['Acceso a vestuarios, lavabos y zonas comunes del club junto a las pistas.', 'Accés a vestidors, lavabos i zones comunes del club al costat de les pistes.'],
    ['Pack de bienvenida sorpresa para todos los participantes inscritos en el torneo.', 'Pack de benvinguda sorpresa per a tots els participants inscrits al torneig.'],
    ['Paletilla de jamón', 'Espatlla de pernil'],
    ['para los campeones! Subcampeones: bolsa con productos cosméticos de', 'per als campions! Subcampions: bossa amb productes cosmètics de'],
    ['y protectores de pala de', 'i protectors de pala de'],
    ['Americana de Consolación: bolsa con productos cosméticos de', 'Americana de Consolació: bossa amb productes cosmètics de'],
    ['+ camiseta', '+ samarreta'],
    ['Además, gran sorteo de patrocinadores durante la entrega de trofeos.', 'A més, gran sorteig de patrocinadors durant l\'entrega de trofeus.'],
    ['Si hay empate a juegos (ej. 2-2), el tanto del juego inacabado servirá para desempatar el partido.', 'Si hi ha empat a jocs (ex. 2-2), el punt del joc inacabat servirà per desempatar el partit.'],
    ['Todos los juegos se deciden con punto de oro en 40-40.', "Tots els jocs es decideixen amb punt d'or a 40-40."],
    ['Ante cualquier desacuerdo en una bola, se repite el punto.', 'Davant qualsevol desacord en una pilota, es repeteix el punt.'],
    ['El ganador debe comunicar el resultado en la carpa central.', 'El guanyador ha de comunicar el resultat a la carpa central.'],
    ['Se anunciarán por megafonía y WhatsApp. ¡Atentos!', "S'anunciaran per megafonia i WhatsApp. Atents!"],
    ['Se exige máxima deportividad y puntualidad en pista.', "S'exigeix màxima esportivitat i puntualitat a pista."],
    ['Mayor cantidad de puntos obtenidos en el grupo.', 'Major quantitat de punts obtinguts al grup.'],
    ['Mejor diferencia de juegos (Favor - Contra).', 'Millor diferència de jocs (A favor - En contra).'],
    ['Resultado directo entre las parejas empatadas.', 'Resultat directe entre les parelles empatades.'],
    ['En caso de persistir el empate técnico absoluto.', "En cas de persistir l'empat tècnic absolut."],
    ['La organización puede modificar horarios por fuerza mayor.', "L'organització pot modificar horaris per força major."],
    ['Cualquier imprevisto será resuelto por el Director del Torneo.', 'Qualsevol imprevist serà resolt pel Director del Torneig.'],
    ['Se proporcionarán botes de bolas nuevas para el torneo.', 'Es proporcionaran pots de pilotes noves per al torneig.'],
    ['Agua disponible durante todo el torneo para los jugadores.', 'Aigua disponible durant tot el torneig per als jugadors.'],
    ['Disponibilidad de lavabos en la zona de pistas.', 'Disponibilitat de lavabos a la zona de pistes.'],
    ['Un pack de bienvenida sorpresa para todos los participantes.', 'Un pack de benvinguda sorpresa per a tots els participants.'],
    ['¡Paletilla de jamón para los grandes ganadores del torneo!', 'Espatlla de pernil per als grans guanyadors del torneig!'],
    ['Americana final de consolación con premios especiales.', 'Americana final de consolació amb premis especials.'],
    ['Las eliminatorias aparecerán aquí cuando la fase de grupos finalice.', 'Les eliminatòries apareixeran aquí quan acabi la fase de grups.'],

    // Hub del Jugador y Banner Mi Pareja (dinámico)
    ['Viendo todos los partidos, pistas y cuadros en vivo', 'Veient tots els partits, pistes i quadres en directe'],
    ['Sigue tu pista, horario y clasificación o entra como espectador', 'Segueix la teva pista, horari i classificació o entra com a espectador'],
    ['¡Ya estáis clasificados en el cuadro final de Eliminatorias!', "Ja esteu classificats al quadre final d'Eliminatòries!"],
    ['¡Has completado todos tus partidos programados!', 'Has completat tots els teus partits programats!'],
    ['Consulta el cuadro de eliminatorias para ver los cruces finales.', "Consulta el quadre d'eliminatòries per veure els encreuaments finals."],
    ['con todos tus partidos, horarios y pistas, y aquí puedes saltar directo a cada sección:', 'amb tots els teus partits, horaris i pistes, i aquí pots saltar directe a cada secció:'],
    ['Consulta a qué hora y en qué pista juega cada partido', 'Consulta a quina hora i a quina pista juga cada partit'],
    ['Guía rápida: tu fase de grupos, clasificación y pistas', 'Guia ràpida: la teva fase de grups, classificació i pistes'],
    ['Selecciona tu pareja o entra como espectador', 'Selecciona la teva parella o entra com a espectador'],
    ['Cruces y eliminatorias de tu categoría', 'Encreuaments i eliminatòries de la teva categoria'],
    ['Solo ver torneo (Modo Espectador)', 'Només veure el torneig (Mode Espectador)'],
    ['Modo Espectador (ver todo)', 'Mode Espectador (veure-ho tot)'],
    ['Fase de Grupos y Clasificación', 'Fase de Grups i Classificació'],
    ['Escribe tu nombre o apellido...', 'Escriu el teu nom o cognom...'],
    ['Sin partidos asignados todavía.', 'Sense partits assignats encara.'],
    ['Ver programación completa', 'Veure programació completa'],
    ['En zona de clasificación', 'En zona de classificació'],
    ['Modo Espectador Activo', 'Mode Espectador Actiu'],
    ['TU AGENDA DEL TORNEO', 'LA TEVA AGENDA DEL TORNEIG'],
    ['Rival confirmado para', 'Rival confirmat per a'],
    ['Viendo todo el torneo', 'Veient tot el torneig'],
    ['-- Selecciona tu pareja (', '-- Selecciona la teva parella ('],
    ['Encuentra tu pareja', 'Troba la teva parella'],
    ['¡En Eliminatorias!', 'A Eliminatòries!'],
    ['Avisar a mi pareja', 'Avisar la meva parella'],
    [', puntos y resultados', ', punts i resultats'],
    ['MODO ESPECTADOR:', 'MODE ESPECTADOR:'],
    ['Balance del duelo', 'Balanç del duel'],
    ['Siguiente partido', 'Següent partit'],
    ['Horarios y Pistas', 'Horaris i Pistes'],
    ['Rival detectado:', 'Rival detectat:'],
    ['Tabla del Grupo', 'Taula del Grup'],
    ['PRÓXIMO DUELO', 'PRÒXIM DUEL'],
    ['JUEGAS CONTRA', 'JUGUES CONTRA'],
    ['Elegir pareja', 'Triar parella'],
    ['Empiezas en ', 'Comences en '],
    ['¡A PISTA YA!', 'A PISTA JA!'],
    ['Cuadro Final', 'Quadre Final'],
    ['Abajo tienes', 'A sota tens'],
    ['TU PAREJA:', 'LA TEVA PARELLA:'],
    ['TU PAREJA', 'LA TEVA PARELLA'],
    ['% victoria ·', '% victòria ·'],
    ['en grupo ·', 'al grup ·'],
    ['Calendario', 'Calendari'],
    ['Tu Agenda', 'La Teva Agenda'],
    ['Juegas en', 'Jugues a'],
    ['Minimizar', 'Minimitzar'],
    ['VICTORIA', 'VICTÒRIA'],
    ['Victoria', 'Victòria'],
    ['Avísame', "Avisa'm"],
    ['Cambiar', 'Canviar'],
    ['Próx.', 'Pròx.'],

    // Hub / Inicio (frases largas y fragmentos con <strong>)
    ['Escribe tu nombre o pulsa sobre tu pareja abajo: se guardará automáticamente en este móvil para mostrarte siempre tu pista, tu rival y tus opciones de pasar.', 'Escriu el teu nom o prem sobre la teva parella a sota: es guardarà automàticament en aquest mòbil per mostrar-te sempre la teva pista, el teu rival i les teves opcions de passar.'],
    ['Escribe tu nombre o pulsa sobre tu pareja abajo:', 'Escriu el teu nom o prem sobre la teva parella a sota:'],
    ['se guardará automáticamente en este móvil', 'es guardarà automàticament en aquest mòbil'],
    ['para mostrarte siempre tu pista, tu rival y tus opciones de pasar.', 'per mostrar-te sempre la teva pista, el teu rival i les teves opcions de passar.'],
    ['Escribe tu nombre (ej: Laura, Marc, David...)', 'Escriu el teu nom (ex: Laura, Marc, David...)'],
    ['Escribe tu nombre o pulsa sobre tu pareja abajo: se guardará automáticamente', 'Escriu el teu nom o prem sobre la teva parella a sota: es guardarà automàticament'],
    ['en tu dispositivo para entrar directo a tus partidos.', 'al teu dispositiu per entrar directe als teus partits.'],
    ['en tu móvil para ver siempre tus horarios, pista y posición.', 'al teu mòbil per veure sempre els teus horaris, pista i posició.'],
    ['Elige tu pareja para ver siempre tu próximo partido y clasificación', 'Tria la teva parella per veure sempre el teu pròxim partit i classificació'],
    ['Encuentra tu pareja y sigue tu torneo', 'Troba la teva parella i segueix el teu torneig'],
    ['Todos los turnos programados están completados.', 'Tots els torns programats estan completats.'],
    ['No hay partidos en juego en este instante.', 'No hi ha partits en joc en aquest instant.'],
    ['No hay partidos en juego en este momento', 'No hi ha partits en joc en aquest moment'],
    ['Todos los partidos de fase completados', 'Tots els partits de fase completats'],
    ['MODO JUGADOR EN DIRECTO', 'MODE JUGADOR EN DIRECTE'],
    ['PROGRESO DEL TORNEO', 'PROGRÉS DEL TORNEIG'],
    ['PRÓXIMO TURNO DEL CLUB', 'PRÒXIM TORN DEL CLUB'],
    ['EN PISTAS AHORA', 'A PISTES ARA'],
    ['RESULTADOS EN VIVO', 'RESULTATS EN DIRECTE'],
    ['ÚLTIMA HORA · RESULTADOS EN VIVO', 'ÚLTIMA HORA · RESULTATS EN DIRECTE'],
    ['COLABORADOR', 'COL·LABORADOR'],

    // Cabecera y avisos globales
    ['Barcelona · Edición Especial Navidad', 'Barcelona · Edició Especial Nadal'],
    ['5º OPEN SOMOS', '5è OPEN SOMOS'],
    ['🎄 NAVIDAD', '🎄 NADAL'],
    ['SINCRONIZADO', 'SINCRONITZAT'],
    ['Sincronizado', 'Sincronitzat'],
    ['CONECTANDO...', 'CONNECTANT...'],
    ['Conectando...', 'Connectant...'],
    ['SIN CONEXIÓN', 'SENSE CONNEXIÓ'],
    ['Sin conexión', 'Sense connexió'],
    ['RELOJ GENERAL DE PISTAS:', 'RELLOTGE GENERAL DE PISTES:'],
    ['TURNO EN CURSO:', 'TORN EN CURS:'],
    ['¡FIN DE TIEMPO!', 'FI DE TEMPS!'],
    ['FIN DE TIEMPO', 'FI DE TEMPS'],
    ['Modo TV Carpa Central', 'Mode TV Carpa Central'],
    ['Panel Organización', 'Panell Organització'],
    ['Navegación principal', 'Navegació principal'],

    // Mi Torneo / Banner Mi Pareja / Hub
    ['MODO MI PAREJA:', 'MODE LA MEVA PARELLA:'],
    ['-- Selecciona tu pareja --', '-- Selecciona la teva parella --'],
    ['Selecciona tu pareja', 'Selecciona la teva parella'],
    ['PRÓXIMO PARTIDO', 'PRÒXIM PARTIT'],
    ['Próximo partido', 'Pròxim partit'],
    ['MI PAREJA', 'LA MEVA PARELLA'],
    ['Mi Pareja', 'La Meva Parella'],
    ['MI TORNEO', 'EL MEU TORNEIG'],
    ['Mi Torneo', 'El Meu Torneig'],
    ['Cambiar pareja', 'Canviar parella'],
    ['Ver clasificación', 'Veure classificació'],
    ['Ver mis partidos', 'Veure els meus partits'],
    ['Ver programación', 'Veure programació'],
    ['Tus partidos', 'Els teus partits'],
    ['Tu grupo', 'El teu grup'],
    ['Tu posición', 'La teva posició'],
    ['En juego ahora', 'En joc ara'],
    ['EN JUEGO AHORA', 'EN JOC ARA'],
    ['Últimos resultados', 'Últims resultats'],
    ['ÚLTIMOS RESULTADOS', 'ÚLTIMS RESULTATS'],
    ['Colaboradores Oficiales', 'Col·laboradors Oficials'],
    ['Patrocinadores Oficiales', 'Patrocinadors Oficials'],
    ['PATROCINADORES', 'PATROCINADORS'],
    ['COLABORADORES', 'COL·LABORADORS'],

    // Programación
    ['PROGRAMACIÓN COMPLETA', 'PROGRAMACIÓ COMPLETA'],
    ['Generando cuadrante...', 'Generant quadrant...'],
    ['Buscar jugador o pista...', 'Cercar jugador o pista...'],
    ['Filtrar jugador o pista...', 'Filtrar jugador o pista...'],
    ['Buscar jugador...', 'Cercar jugador...'],
    ['No hay partidos con estos filtros.', 'No hi ha partits amb aquests filtres.'],
    ['No hay partidos que coincidan con este filtro.', 'No hi ha partits que coincideixin amb aquest filtre.'],
    ['Ver toda la programación', 'Veure tota la programació'],
    ['Borrar filtros', 'Esborrar filtres'],
    ['Mis partidos', 'Els meus partits'],
    ['TU PARTIDO', 'EL TEU PARTIT'],
    ['Por Hora', 'Per Hora'],
    ['Por Pista', 'Per Pista'],
    ['Cuadrante', 'Quadrant'],
    ['Finalizados', 'Finalitzats'],
    ['FINALIZADO', 'FINALITZAT'],
    ['Pendientes', 'Pendents'],
    ['PENDIENTE', 'PENDENT'],
    ['EN JUEGO', 'EN JOC'],
    ['En juego', 'En joc'],
    ['en juego', 'en joc'],
    ['Mostrando', 'Mostrant'],
    ['Todas', 'Totes'],
    ['Todos', 'Tots'],
    ['AHORA', 'ARA'],

    // Clasificación, Partidos y Eliminatorias
    ['FASE ELIMINATORIA', 'FASE ELIMINATÒRIA'],
    ['Fase Eliminatoria', 'Fase Eliminatòria'],
    ['FASE DE GRUPOS', 'FASE DE GRUPS'],
    ['Fase de Grupos', 'Fase de Grups'],
    ['Cuartos de Final', 'Quarts de Final'],
    ['CUARTOS DE FINAL', 'QUARTS DE FINAL'],
    ['Cuartos ', 'Quarts '],
    ['CUARTOS ', 'QUARTS '],
    ['Octavos de Final', 'Vuitens de Final'],
    ['OCTAVOS DE FINAL', 'VUITENS DE FINAL'],
    ['Octavos ', 'Vuitens '],
    ['OCTAVOS ', 'VUITENS '],
    ['Tercer puesto', 'Tercer lloc'],
    ['Clasificación', 'Classificació'],
    ['CLASIFICACIÓN', 'CLASSIFICACIÓ'],
    ['Eliminatorias', 'Eliminatòries'],
    ['ELIMINATORIAS', 'ELIMINATÒRIES'],
    ['Programación', 'Programació'],
    ['PROGRAMACIÓN', 'PROGRAMACIÓ'],
    ['Estadísticas', 'Estadístiques'],
    ['ESTADÍSTICAS', 'ESTADÍSTIQUES'],
    ['Clasificados', 'Classificats'],
    ['Clasificado', 'Classificat'],
    ['Ganadores', 'Guanyadors'],
    ['Ganador', 'Guanyador'],
    ['Consolación', 'Consolació'],
    ['CONSOLACIÓN', 'CONSOLACIÓ'],
    ['Partidos', 'Partits'],
    ['PARTIDOS', 'PARTITS'],
    ['Partido', 'Partit'],
    ['PARTIDO', 'PARTIT'],
    ['partidos', 'partits'],
    ['partido', 'partit'],
    ['Parejas', 'Parelles'],
    ['PAREJAS', 'PARELLES'],
    ['Pareja', 'Parella'],
    ['PAREJA', 'PARELLA'],
    ['Jugados', 'Jugats'],
    ['JUGADOS', 'JUGATS'],
    ['Grupos', 'Grups'],
    ['GRUPOS', 'GRUPS'],
    ['Grupo', 'Grup'],
    ['GRUPO', 'GRUP'],
    ['Cuadro', 'Quadre'],
    ['CUADRO', 'QUADRE'],
    ['Inicio', 'Inici'],
    ['INICIO', 'INICI'],

    // Normativa Oficial (títulos y etiquetas cortas)
    ['FORMATO Y SISTEMA DE JUEGO', 'FORMAT I SISTEMA DE JOC'],
    ['PUNTUALIDAD, W.O. Y LESIONES', 'PUNTUALITAT, W.O. I LESIONS'],
    ['PUNTUACIÓN Y DESEMPATES', 'PUNTUACIÓ I DESEMPATS'],
    ['ELIMINATORIAS Y CONSOLACIÓN', 'ELIMINATÒRIES I CONSOLACIÓ'],
    ['PROTOCOLO Y FAIR PLAY', 'PROTOCOL I FAIR PLAY'],
    ['ORGANIZACIÓN Y DERECHOS', 'ORGANITZACIÓ I DRETS'],
    ['EQUIPAMIENTO Y SERVICIOS', 'EQUIPAMENT I SERVEIS'],
    ['PREMIOS Y EVENTO', 'PREMIS I ESDEVENIMENT'],
    ['CALENTAMIENTO:', 'ESCALFAMENT:'],
    ['PUNTO DE ORO (40-40):', "PUNT D'OR (40-40):"],
    ['DURACIÓN Y BOCINA:', 'DURADA I BOTZINA:'],
    ['CORTESÍA Y W.O. (WALKOVER):', 'CORTESIA I W.O. (WALKOVER):'],
    ['LESIÓN O RETIRADA:', 'LESIÓ O RETIRADA:'],
    ['SUSTITUCIONES:', 'SUBSTITUCIONS:'],
    ['2º DIFERENCIA DE JUEGOS:', '2n DIFERÈNCIA DE JOCS:'],
    ['3º ENFRENTAMIENTO DIRECTO:', '3r ENFRONTAMENT DIRECTE:'],
    ['4º JUEGOS A FAVOR:', '4t JOCS A FAVOR:'],
    ['5º SORTEO TÉCNICO:', '5è SORTEIG TÈCNIC:'],
    ['CLASIFICACIÓN A CUADRO FINAL:', 'CLASSIFICACIÓ A QUADRE FINAL:'],
    ['FORMATO DE ELIMINATORIAS Y FINAL:', 'FORMAT D\'ELIMINATÒRIES I FINAL:'],
    ['AUTOARBITRAJE (DUDA = REPETICIÓN):', 'AUTOARBITRATGE (DUBTE = REPETICIÓ):'],
    ['ENTREGA DE RESULTADOS:', 'ENTREGA DE RESULTATS:'],
    ['AVISOS Y CONDUCTA:', 'AVISOS I CONDUCTA:'],
    ['DIRECCIÓN DEL TORNEO:', 'DIRECCIÓ DEL TORNEIG:'],
    ['DERECHOS DE IMAGEN:', 'DRETS D\'IMATGE:'],
    ['RESPONSABILIDAD:', 'RESPONSABILITAT:'],
    ['BOLAS OFICIALES:', 'PILOTES OFICIALS:'],
    ['HIDRATACIÓN:', 'HIDRATACIÓ:'],
    ['INSTALACIONES:', 'INSTAL·LACIONS:'],
    ['CAMPEONES:', 'CAMPIONS:'],
    ['SORTEOS Y CONSOLACIÓN:', 'SORTEIGS I CONSOLACIÓ:'],
    ['Reglas, Protocolos y Estándares del Torneo', 'Regles, Protocols i Estàndards del Torneig'],
    ['SISTEMA DE JUEGO', 'SISTEMA DE JOC'],
    ['PUNTO DE ORO:', "PUNT D'OR:"],
    ['DUDA = REPETICIÓN:', 'DUBTE = REPETICIÓ:'],
    ['FIN DE TIEMPO:', 'FI DE TEMPS:'],
    ['El juego en curso', 'El joc en curs'],
    ['no puntúa', 'no puntua'],
    ['al sonar la bocina.', 'en sonar la botzina.'],
    ['Excepción:', 'Excepció:'],
    ['PROTOCOLO Y ÉTICA', 'PROTOCOL I ÈTICA'],
    ['RESULTADOS:', 'RESULTATS:'],
    ['SORTEOS:', 'SORTEIGS:'],
    ['CRITERIOS DESEMPATE', 'CRITERIS DE DESEMPAT'],
    ['1º PUNTOS:', '1r PUNTS:'],
    ['2º DIFERENCIA:', '2n DIFERÈNCIA:'],
    ['3º ENFRENTAMIENTO:', '3r ENFRONTAMENT:'],
    ['4º SORTEO:', '4t SORTEIG:'],
    ['ORGANIZACIÓN', 'ORGANITZACIÓ'],
    ['AUTORIDAD:', 'AUTORITAT:'],
    ['DECISIÓN FINAL:', 'DECISIÓ FINAL:'],
    ['EQUIPAMIENTO', 'EQUIPAMENT'],
    ['BOLAS NUEVAS:', 'PILOTES NOVES:'],
    ['AGUA:', 'AIGUA:'],
    ['PREMIOS & EVENTO', 'PREMIS I ESDEVENIMENT'],
    ['BIENVENIDA:', 'BENVINGUDA:'],
    ['GANADORES:', 'GUANYADORS:'],
    ['CONSOLACIÓN:', 'CONSOLACIÓ:'],

    // Estadísticas & Oráculo
    ['ESTADÍSTICAS DEL TORNEO', 'ESTADÍSTIQUES DEL TORNEIG'],
    ['Total Partidos', 'Total Partits'],
    ['Completado', 'Completat'],
    ['Juegos/Partido', 'Jocs/Partit'],
    ['Mejor Pareja', 'Millor Parella'],
    ['Top 10 Parejas - Juegos a Favor', 'Top 10 Parelles - Jocs a Favor'],
    ['Distribución por Categoría', 'Distribució per Categoria'],
    ['Diferencia de Juegos (Top 10)', 'Diferència de Jocs (Top 10)'],
    ['Rendimiento por Horario', 'Rendiment per Horari'],
    ['Evolución del Torneo', 'Evolució del Torneig'],
    ['EL ORÁCULO SOMOSPADEL', "L'ORACLE SOMOSPADEL"],
    ['Probabilidad de victoria', 'Probabilitat de victòria'],
    ['Partido muy igualado', 'Partit molt igualat'],
    ['Favorito', 'Favorit'],
    ['Juegos', 'Jocs'],
    ['juegos', 'jocs'],
    ['Puntos', 'Punts'],
    ['puntos', 'punts'],
    ['Torneo', 'Torneig'],
    ['TORNEO', 'TORNEIG'],

    // Categorías (solo visualización)
    ['4ª Femenina', '4a Femenina'],
    ['4ª Masculina', '4a Masculina'],
    ['3ª Masculina', '3a Masculina'],
    ['4ª Mixta', '4a Mixta'],
    ['3ª Mixta', '3a Mixta'],
    ['4ª Fem', '4a Fem'],
    ['4ª Mix', '4a Mix'],
    ['4ª Masc', '4a Masc'],
    ['3ª Mix', '3a Mix'],
    ['3ª Masc', '3a Masc'],

    // Textos faltantes de index.html (Cabecera, Menú móvil, PWA, Banners, Modales, Footer, Ticker)
    ['Saltar al contenido principal', 'Saltar al contingut principal'],
    ['¡Tócame para saber más! 🎾', "Toca'm per saber-ne més! 🎾"],
    ['Buscador Rápido de Jugadores', 'Cercador Ràpid de Jugadors'],
    ['Cambiar Idioma (ES / CA)', 'Canviar Idioma (ES / CA)'],
    ['Compartir App / Código QR', 'Compartir App / Codi QR'],
    ['Cargando datos del torneo en directo...', 'Carregant dades del torneig en directe...'],
    ['Instala la App Oficial', "Instal·la l'App Oficial"],
    ['Acceso rápido en pantalla completa y resultados al instante', "Accés ràpid en pantalla completa i resultats a l'instant"],
    ['Instalar', 'Instal·lar'],
    ['Descargar PDF', 'Descarregar PDF'],
    ['Buscar jugador o equipo...', 'Cercar jugador o equip...'],
    ['Buscar partido por jugadora o equipo...', 'Cercar partit per jugadora o equip...'],
    ['Cargando horarios y pistas...', 'Carregant horaris i pistes...'],
    ['RESULTADOS', 'RESULTATS'],
    ['Resultados', 'Resultats'],

    // Normativa (fragmentos dentro de <strong> y textos restantes)
    ['3 minutos', '3 minuts'],
    ['Punto de Oro', "Punt d'Or"],
    ['30 minutos', '30 minuts'],
    ['5 minutos', '5 minuts'],
    ['(si suena la bocina con empate a juegos, el punto decisivo otorga los 3 pts).', '(si sona la botzina amb empat a jocs, el punt decisiu atorga els 3 pts).'],
    ['Victoria =', 'Victòria ='],
    ['Empate =', 'Empat ='],
    ['Derrota =', 'Derrota ='],

    // Estadísticas / Data Lab
    ['SOMOSPADEL BCN · DATOS EN DIRECTO', 'SOMOSPADEL BCN · DADES EN DIRECTE'],
    ['ESTADÍSTICAS Y RENDIMIENTO DEL TORNEO', 'ESTADÍSTIQUES I RENDIMENT DEL TORNEIG'],
    ['Consulta el rendimiento de cada pareja, compara rivales cara a cara, revisa los récords del torneo y descubre quién tiene más opciones de pasar de ronda.', 'Consulta el rendiment de cada parella, compara rivals cara a cara, revisa els rècords del torneig i descobreix qui té més opcions de passar de ronda.'],
    ['Crónica IG / WhatsApp', 'Crònica IG / WhatsApp'],
    ['Partidos Categoría', 'Partits Categoria'],
    ['Partidos Apretados', 'Partits Ajustats'],
    ['HALL OF FAME Y RÉCORDS DEL TORNEO', 'HALL OF FAME I RÈCORDS DEL TORNEIG'],
    ['Actualizado con cada resultado', 'Actualitzat amb cada resultat'],
    ['COMPARADOR CARA A CARA Y RADAR DE JUEGO', 'COMPARADOR CARA A CARA I RADAR DE JOC'],
    ['Compara cualquier pareja de la categoría', 'Compara qualsevol parella de la categoria'],
    ['PAREJA A', 'PARELLA A'],
    ['PAREJA B', 'PARELLA B'],
    ['RANKING DE RENDIMIENTO Y OPCIONES DE CLASIFICACIÓN', 'RÀNQUING DE RENDIMENT I OPCIONS DE CLASSIFICACIÓ'],
    ['Basado en resultados reales y nivel de los rivales', 'Basat en resultats reals i nivell dels rivals'],
    ['Pareja & DNA', 'Parella & DNA'],
    ['Clasif. %', 'Classif. %'],
    ['TERMÓMETRO DE GRUPOS (GRUPO DE LA MUERTE)', 'TERMÒMETRE DE GRUPS (GRUP DE LA MORT)'],
    ['Mide paridad, partidos apretados e intensidad media por grupo', 'Mesura paritat, partits ajustats i intensitat mitjana per grup'],
    ['Analítica de Pistas (Intensidad)', 'Analítica de Pistes (Intensitat)'],
    ['Se necesitan al menos 2 parejas en esta categoría para el Cara a Cara IA.', 'Es necessiten almenys 2 parelles en aquesta categoria per al Cara a Cara IA.'],
    ['No hay parejas registradas en esta categoría.', 'No hi ha parelles registrades en aquesta categoria.'],
    ['Sin datos de grupos disponibles.', 'Sense dades de grups disponibles.'],
    ['No hay suficientes datos para predicciones', 'No hi ha prou dades per a prediccions'],
    ['Error calculando predicciones', 'Error calculant prediccions'],

    // Colaboradores, Banner LIT, Footer, Ticker, Buscador y Modal PDF
    ['COLABORADORES OFICIALES', 'COL·LABORADORS OFICIALS'],
    ['COLABORADOR OFICIAL', 'COL·LABORADOR OFICIAL'],
    ['Gracias a las marcas que hacen posible el 5º OPEN SOMOSPÁDEL BCN', 'Gràcies a les marques que fan possible el 5è OPEN SOMOSPÀDEL BCN'],
    ['DE DESCUENTO', 'DE DESCOMPTE'],
    ['VER OFERTA', 'VEURE OFERTA'],
    ['-10 € DTO', '-10 € DTE'],
    ['LIT · 10 € de descuento exclusivo', 'LIT · 10 € de descompte exclusiu'],
    ['10 € de descuento exclusivo', '10 € de descompte exclusiu'],
    ['Regalo especial de', 'Regal especial de'],
    ['para nuestra comunidad de', 'per a la nostra comunitat de'],
    ['Sin compra mínima · Compras únicas · No acumulable', 'Sense compra mínima · Compres úniques · No acumulable'],
    ['Código:', 'Codi:'],
    ['Copiar e ir a LIT', 'Copiar i anar a LIT'],
    ['MARCADOR EN VIVO', 'MARCADOR EN DIRECTE'],
    ['PISTA CENTRAL · LIVE', 'PISTA CENTRAL · EN DIRECTE'],
    ['Buscador Instantáneo', 'Cercador Instantani'],
    ['Busca tu nombre, rival o pista (ej: Pista 4)...', 'Cerca el teu nom, rival o pista (ex: Pista 4)...'],
    ['Filtrar solo por mi pareja', 'Filtrar només per la meva parella'],
    ['Categoría', 'Categoria'],
    ['Ninguna', 'Cap'],
    ['Sin empezar', 'Sense començar'],
    ['Por jugar', 'Per jugar'],
    ['Próximos partidos', 'Pròxims partits'],
    ['Próximo turno', 'Pròxim torn'],
    ['Ver detalles', 'Veure detalls'],
    ['Compartir', 'Compartir'],
    ['Cerrar', 'Tancar'],
    ['Hoy', 'Avui'],
    ['Mañana', 'Demà']
];

let currentAppLang = 'es';
let isTranslatingDom = false;
let langObserver = null;
let langObserverTimer = null;

function translateTextEsToCa(text) {
    if (!text || !text.trim()) return text;
    // Normalizar saltos de línea / espacios múltiples del HTML para que coincidan las frases completas
    let out = text.replace(/\s+/g, ' ');
    for (let i = 0; i < CA_PHRASE_REPLACEMENTS.length; i++) {
        const [es, ca] = CA_PHRASE_REPLACEMENTS[i];
        if (out.includes(es)) {
            out = out.split(es).join(ca);
        }
    }
    return out;
}

function translateSubtree(root, lang) {
    if (!root || isTranslatingDom) return;
    isTranslatingDom = true;
    try {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const parent = node.parentElement;
                if (!parent) return NodeFilter.FILTER_REJECT;
                const tag = parent.tagName;
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'SVG') {
                    return NodeFilter.FILTER_REJECT;
                }
                if (parent.closest('[data-i18n]') || parent.closest('#lang-toggle-btn')) {
                    return NodeFilter.FILTER_REJECT;
                }
                if (!node.nodeValue || !node.nodeValue.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        const nodes = [];
        let n;
        while ((n = walker.nextNode())) nodes.push(n);

        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (lang === 'ca') {
                if (node.__origEsText === undefined || (node.__lastTranslatedCa !== undefined && node.nodeValue !== node.__lastTranslatedCa)) {
                    node.__origEsText = node.nodeValue;
                }
                const translated = translateTextEsToCa(node.__origEsText);
                node.__lastTranslatedCa = translated;
                if (node.nodeValue !== translated) {
                    node.nodeValue = translated;
                }
            } else if (node.__origEsText !== undefined) {
                if (node.nodeValue !== node.__origEsText) {
                    node.nodeValue = node.__origEsText;
                }
                node.__lastTranslatedCa = undefined;
            }
        }

        // Traducir placeholders de inputs
        const inputs = root.querySelectorAll ? root.querySelectorAll('input[placeholder]') : [];
        inputs.forEach(inp => {
            if (lang === 'ca') {
                const currentPh = inp.getAttribute('placeholder') || '';
                if (inp.dataset.origEsPlaceholder === undefined || (inp.dataset.lastCaPlaceholder !== undefined && currentPh !== inp.dataset.lastCaPlaceholder)) {
                    inp.dataset.origEsPlaceholder = currentPh;
                }
                const tr = translateTextEsToCa(inp.dataset.origEsPlaceholder);
                inp.dataset.lastCaPlaceholder = tr;
                if (currentPh !== tr) {
                    inp.setAttribute('placeholder', tr);
                }
            } else if (inp.dataset.origEsPlaceholder !== undefined) {
                inp.setAttribute('placeholder', inp.dataset.origEsPlaceholder);
                delete inp.dataset.lastCaPlaceholder;
            }
        });
    } finally {
        isTranslatingDom = false;
    }
}

function ensureLangObserver() {
    if (langObserver || typeof MutationObserver === 'undefined') return;
    langObserver = new MutationObserver(() => {
        if (currentAppLang !== 'ca' || isTranslatingDom) return;
        clearTimeout(langObserverTimer);
        langObserverTimer = setTimeout(() => {
            if (currentAppLang === 'ca') {
                translateSubtree(document.body, 'ca');
            }
        }, 45);
    });
    if (document.body) {
        langObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
}

function applyAppLanguage(lang) {
    const code = (lang === 'ca') ? 'ca' : 'es';
    currentAppLang = code;
    const dict = APP_I18N[code];
    document.documentElement.lang = code;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
    });
    const btn = document.getElementById('lang-toggle-btn');
    if (btn) btn.textContent = code === 'ca' ? 'CAT' : 'ES';

    translateSubtree(document.body, code);
    ensureLangObserver();
}

function toggleAppLanguage() {
    const current = localStorage.getItem('somospadel_lang') || 'es';
    const next = current === 'es' ? 'ca' : 'es';
    localStorage.setItem('somospadel_lang', next);
    applyAppLanguage(next);
}

window.toggleAppLanguage = toggleAppLanguage;
document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('somospadel_lang');
    if (saved === 'ca' || saved === 'es') applyAppLanguage(saved);
    else applyAppLanguage('es');
});
window.startEventTimer = startEventTimer;
window.togglePauseEventTimer = togglePauseEventTimer;
window.stopEventTimer = stopEventTimer;
window.sendTvAnnouncement = sendTvAnnouncement;
window.clearTvAnnouncement = clearTvAnnouncement;
window.copyNextTurnWhatsApp = copyNextTurnWhatsApp;
window.delayCourtMatches = delayCourtMatches;

// ==========================================================================
// EXPERIENCIA PRO MÓVIL: HÁPTICA, ALERTAS EN PISTA, BUSCADOR GLOBAL Y FICHA
// ==========================================================================

function triggerHaptic(ms = 12) {
    try {
        if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
}

function manualForceRefresh() {
    triggerHaptic(15);
    if (window.isFirebaseActive && window.db) {
        updateCloudSyncIndicator('connecting', 'Actualizando...');
        window.db.ref(FIREBASE_STATE_PATH).once('value')
            .then(snap => {
                const d = normalizeCloudTournamentData(snap.val());
                if (d && d.editionVersion === APP_VERSION && Array.isArray(d.matches) && d.matches.length > 0) {
                    if (!Array.isArray(d.categories) || !d.categories.length) {
                        d.categories = [...new Set(d.matches.map(m => m.category).filter(Boolean))];
                    }
                    tournamentData = d;
                    localStorage.setItem('tournamentData', JSON.stringify(tournamentData));
                    updateUI();
                }
                updateCloudSyncIndicator('online');
                showToast('Datos sincronizados en tiempo real', 'success', 2000);
            })
            .catch(() => {
                updateCloudSyncIndicator(navigator.onLine ? 'online' : 'offline');
                showToast('Mostrando últimos datos guardados en tu móvil', 'info', 2200);
            });
    } else {
        updateUI();
        showToast('Vista actualizada', 'info', 1800);
    }
}
window.manualForceRefresh = manualForceRefresh;

// --- ALERTAS EN VIVO PARA LA PAREJA DEL JUGADOR (Notificación + Vibración) ---
const prevMyMatchStatusMap = new Map();

function isPlayerAlertsEnabled() {
    return localStorage.getItem('somospadel_live_alerts') === '1';
}

async function togglePlayerLiveAlerts() {
    triggerHaptic(15);
    const currentlyOn = isPlayerAlertsEnabled();
    if (currentlyOn) {
        localStorage.setItem('somospadel_live_alerts', '0');
        showToast('Avisos de pista desactivados', 'info', 2200);
        renderPlayerHub();
        return;
    }

    if ('Notification' in window && Notification.permission === 'default') {
        try {
            await Notification.requestPermission();
        } catch (_) {}
    }
    localStorage.setItem('somospadel_live_alerts', '1');
    showToast('¡Avisos activados! Te vibrará el móvil cuando tu partido entre en pista', 'success', 3800);
    renderPlayerHub();
}
window.togglePlayerLiveAlerts = togglePlayerLiveAlerts;
window.isPlayerAlertsEnabled = isPlayerAlertsEnabled;

function checkMyTeamLiveTransitions(matches) {
    const fav = localStorage.getItem('somospadel_my_team');
    if (!fav || !Array.isArray(matches)) return;

    const myMatches = matches.filter(m => m.teamA === fav || m.teamB === fav);
    myMatches.forEach(m => {
        const prev = prevMyMatchStatusMap.get(m.id);
        if (prev && prev !== 'live' && m.status === 'live') {
            const rival = m.teamA === fav ? m.teamB : m.teamA;
            const msg = `🎾 ¡A PISTA! Tu partido en ${m.court} contra ${rival} acaba de empezar.`;
            triggerHaptic([120, 60, 140]);
            showToast(msg, 'warning', 7000);

            if (isPlayerAlertsEnabled() && 'Notification' in window && Notification.permission === 'granted') {
                try {
                    new Notification('¡Tu partido está EN JUEGO! 🎾', {
                        body: `${m.court} · ${fav} vs ${rival}`,
                        icon: 'logo-somospadel-bcn.png',
                        tag: `match-live-${m.id}`
                    });
                } catch (_) {}
            }
        }
        prevMyMatchStatusMap.set(m.id, m.status);
    });
}
window.checkMyTeamLiveTransitions = checkMyTeamLiveTransitions;

// --- DESCARGA DE RECORDATORIO AL CALENDARIO DEL MÓVIL (.ICS NATIVO iOS/Android) ---
function downloadMatchCalendarReminder(matchId) {
    triggerHaptic(15);
    const match = (tournamentData?.matches || []).find(m => m.id === matchId);
    if (!match || !match.time || !match.time.includes(':')) {
        showToast('Este partido aún no tiene hora confirmada.', 'warning', 2500);
        return;
    }

    const [hh, mm] = match.time.split(':').map(Number);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
    const end = new Date(start.getTime() + 30 * 60 * 1000);

    const pad = n => String(n).padStart(2, '0');
    const fmtLocal = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

    const stageLabel = match.stage && match.stage !== 'group' ? (match.matchName || match.stage.toUpperCase()) : `Grupo ${match.group}`;
    const title = `🎾 Pádel (${match.court}): ${match.teamA} vs ${match.teamB}`;
    const desc = `5º OPEN SOMOSPÁDEL BCN - ${match.category} (${stageLabel}). Presentarse en ${match.court} 5 min antes.`;

    const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//SomosPadel Barcelona//Torneo App//ES',
        'BEGIN:VEVENT',
        `UID:somospadel-match-${match.id}@somospadelbcn`,
        `DTSTAMP:${fmtLocal(now)}`,
        `DTSTART:${fmtLocal(start)}`,
        `DTEND:${fmtLocal(end)}`,
        `SUMMARY:${title.replace(/[,;]/g, ' ')}`,
        `LOCATION:${(match.court || 'Club SomosPadel Barcelona').replace(/[,;]/g, ' ')}`,
        `DESCRIPTION:${desc.replace(/\n/g, '\\n')}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT10M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Tu partido de pádel empieza en 10 minutos',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `partido_${match.court.replace(/\s+/g, '_').toLowerCase()}_${match.time.replace(':', '')}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Recordatorio generado (aviso 10 min antes)', 'success', 3000);
}
window.downloadMatchCalendarReminder = downloadMatchCalendarReminder;

// --- BUSCADOR INSTANTÁNEO GLOBAL (JUGADORES, PAREJAS Y PISTAS) ---
function openQuickPlayerSearch() {
    triggerHaptic(12);
    const modal = document.getElementById('quick-search-modal');
    const inp = document.getElementById('qsm-input');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderQuickSearchResults(inp ? inp.value : '');
    setTimeout(() => { if (inp) inp.focus(); }, 90);
}

function closeQuickPlayerSearch() {
    const modal = document.getElementById('quick-search-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function clearQuickSearchInput() {
    const inp = document.getElementById('qsm-input');
    const clr = document.getElementById('qsm-clear');
    if (inp) {
        inp.value = '';
        inp.focus();
    }
    if (clr) clr.style.display = 'none';
    renderQuickSearchResults('');
}

function renderQuickSearchResults(rawQuery) {
    const box = document.getElementById('qsm-results');
    const clr = document.getElementById('qsm-clear');
    if (!box) return;
    const q = normalizeText(rawQuery || '').trim();
    if (clr) clr.style.display = q.length > 0 ? 'inline-flex' : 'none';

    const allTeams = getAllUniqueTeams();
    const allMatches = tournamentData?.matches || [];
    const spectatorNow = isSpectatorMode();
    const fav = spectatorNow ? '' : (localStorage.getItem('somospadel_my_team') || '');

    if (!q) {
        const liveNow = allMatches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play');
        let html = `
            <button type="button" class="qsm-item qsm-spectator-item ${spectatorNow ? 'is-fav' : ''}" onclick="setSpectatorMode(); closeQuickPlayerSearch();">
                <div class="qsm-item-main">
                    <strong>👀 Modo Espectador (Ver todo el torneo)</strong>
                    <span>Explora pistas, horarios, grupos y cuadros sin fijar pareja</span>
                </div>
                <span class="qsm-action-tag">${spectatorNow ? 'Activo' : 'Activar'}</span>
            </button>
        `;
        if (liveNow.length) {
            html += `<div class="qsm-group-label"><span class="live-dot-inline"></span> EN PISTA AHORA (${liveNow.length})</div>`;
            html += liveNow.slice(0, 6).map(m => `
                <button type="button" class="qsm-item qsm-match-item is-live" onclick="closeQuickPlayerSearch(); openMatchDetailSheet(${m.id});">
                    <div class="qsm-item-main">
                        <strong>${safeHtml(m.court)} · ${safeHtml(m.category)}</strong>
                        <span>${safeHtml(m.teamA)} <b>${m.scoreA ?? 0}-${m.scoreB ?? 0}</b> ${safeHtml(m.teamB)}</span>
                    </div>
                    <span class="qsm-pill-live">LIVE</span>
                </button>
            `).join('');
        }
        html += `<div class="qsm-group-label"><i class="fas fa-users"></i> TOCA TU PAREJA PARA SEGUIR TU TORNEO</div>`;
        html += allTeams.slice(0, 20).map(t => `
            <button type="button" class="qsm-item ${fav === t.name ? 'is-fav' : ''}" data-pick-team="${safeHtml(t.name)}" data-close-qsm="1">
                <div class="qsm-item-main">
                    <strong>${fav === t.name ? '⭐ ' : ''}${safeHtml(t.name)}</strong>
                    <span>${safeHtml(t.category)} · Grupo ${safeHtml(t.group)}</span>
                </div>
                <span class="qsm-action-tag">${fav === t.name ? 'Fijada' : 'Elegir'}</span>
            </button>
        `).join('');
        box.innerHTML = html;
        return;
    }

    const isSpectatorQuery = 'espectador'.includes(q) || 'ver todo'.includes(q);
    const matchingTeams = allTeams.filter(t =>
        normalizeText(t.name).includes(q) || normalizeText(t.category).includes(q)
    ).slice(0, 10);

    const matchingMatches = allMatches.filter(m =>
        normalizeText(m.teamA).includes(q) ||
        normalizeText(m.teamB).includes(q) ||
        normalizeText(m.court).includes(q) ||
        normalizeText(m.time).includes(q) ||
        normalizeText(m.category).includes(q)
    ).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')).slice(0, 12);

    if (!isSpectatorQuery && !matchingTeams.length && !matchingMatches.length) {
        box.innerHTML = `
            <div class="qsm-empty"><i class="fas fa-search"></i><p>Sin coincidencias para "${safeHtml(rawQuery)}". Prueba con nombre, apellido o número de pista.</p></div>
            <button type="button" class="qsm-item qsm-spectator-item" onclick="setSpectatorMode(); closeQuickPlayerSearch();">
                <div class="qsm-item-main">
                    <strong>👀 Entrar en Modo Espectador</strong>
                    <span>Ver todos los partidos y cuadros en directo</span>
                </div>
                <span class="qsm-action-tag">Activar</span>
            </button>
        `;
        return;
    }

    let html = '';
    if (isSpectatorQuery) {
        html += `
            <button type="button" class="qsm-item qsm-spectator-item ${spectatorNow ? 'is-fav' : ''}" onclick="setSpectatorMode(); closeQuickPlayerSearch();">
                <div class="qsm-item-main">
                    <strong>👀 Modo Espectador (Ver todo el torneo)</strong>
                    <span>Explora todos los partidos en vivo sin fijar pareja</span>
                </div>
                <span class="qsm-action-tag">${spectatorNow ? 'Activo' : 'Activar'}</span>
            </button>
        `;
    }
    if (matchingTeams.length) {
        html += `<div class="qsm-group-label"><i class="fas fa-user-check"></i> PAREJAS (${matchingTeams.length})</div>`;
        html += matchingTeams.map(t => `
            <button type="button" class="qsm-item ${fav === t.name ? 'is-fav' : ''}" data-pick-team="${safeHtml(t.name)}" data-close-qsm="1">
                <div class="qsm-item-main">
                    <strong>${fav === t.name ? '⭐ ' : ''}${safeHtml(t.name)}</strong>
                    <span>${safeHtml(t.category)} · Grupo ${safeHtml(t.group)}</span>
                </div>
                <span class="qsm-action-tag">Elegir →</span>
            </button>
        `).join('');
    }

    if (matchingMatches.length) {
        html += `<div class="qsm-group-label"><i class="fas fa-table-tennis"></i> PARTIDOS (${matchingMatches.length})</div>`;
        html += matchingMatches.map(m => {
            const isFin = m.status === 'finished';
            const isLive = m.status === 'live';
            const st = isLive ? '<span class="qsm-pill-live">EN JUEGO</span>' : (isFin ? `<span class="qsm-pill-fin">${m.scoreA ?? 0}-${m.scoreB ?? 0}</span>` : `<span class="qsm-pill-time">${safeHtml(m.time)}</span>`);
            return `
                <button type="button" class="qsm-item qsm-match-item" onclick="closeQuickPlayerSearch(); openMatchDetailSheet(${m.id});">
                    <div class="qsm-item-main">
                        <strong>${safeHtml(m.court)} · ${safeHtml(m.category)} ${m.group ? 'G.' + safeHtml(m.group) : safeHtml(m.matchName || '')}</strong>
                        <span>${safeHtml(m.teamA)} vs ${safeHtml(m.teamB)}</span>
                    </div>
                    ${st}
                </button>
            `;
        }).join('');
    }
    box.innerHTML = html;
}
window.openQuickPlayerSearch = openQuickPlayerSearch;
window.closeQuickPlayerSearch = closeQuickPlayerSearch;
window.clearQuickSearchInput = clearQuickSearchInput;
window.renderQuickSearchResults = renderQuickSearchResults;

// --- FICHA INTERACTIVA DE PARTIDO (BOTTOM SHEET CARA A CARA) ---
function openMatchDetailSheet(matchId) {
    triggerHaptic(10);
    const match = (tournamentData?.matches || []).find(m => m.id === matchId);
    const modal = document.getElementById('match-detail-sheet');
    const body = document.getElementById('mds-body');
    if (!match || !modal || !body) return;

    const isLive = match.status === 'live';
    const isFin = match.status === 'finished';
    const sA = parseInt(match.scoreA) || 0;
    const sB = parseInt(match.scoreB) || 0;
    const winA = isFin && (sA > sB || (sA === sB && match.tiebreakWinner === 'A'));
    const winB = isFin && (sB > sA || (sA === sB && match.tiebreakWinner === 'B'));
    const catSlug = getCategoryClass(match.category);
    const stageTxt = match.stage && match.stage !== 'group' ? (match.matchName || match.stage.toUpperCase()) : `Grupo ${match.group}`;

    // Estadísticas comparativas Cara a Cara en su grupo
    let statsA = null, statsB = null, posA = null, posB = null;
    if (match.group) {
        const st = getStandings(match.category, match.group);
        const idxA = st.findIndex(x => x.name === match.teamA);
        const idxB = st.findIndex(x => x.name === match.teamB);
        if (idxA !== -1) { statsA = st[idxA]; posA = idxA + 1; }
        if (idxB !== -1) { statsB = st[idxB]; posB = idxB + 1; }
    }

    const canPickA = match.teamA && !match.teamA.includes('TBD') && !match.teamA.startsWith('Ganador ') && !/^\dº/.test(match.teamA);
    const canPickB = match.teamB && !match.teamB.includes('TBD') && !match.teamB.startsWith('Ganador ') && !/^\dº/.test(match.teamB);

    body.innerHTML = `
        <div class="mds-hero-banner mds-hero-compact mds-cat-${catSlug} ${isLive ? 'is-live' : ''}">
            <div class="mds-top">
                <div class="mds-badges">
                    <span class="mds-cat-pill">${safeHtml(match.category)} · ${safeHtml(stageTxt)}</span>
                    <span class="mds-status-pill ${isLive ? 'is-live' : (isFin ? 'is-fin' : 'is-pend')}">
                        ${isLive ? '🔴 EN JUEGO' : (isFin ? '🏆 FINAL' : '⚡ SIGUIENTE PARTIDO')}
                    </span>
                </div>
                <button type="button" class="pro-sheet-close mds-close-pro" onclick="closeMatchDetailSheet()" aria-label="Cerrar detalle">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>

        <div class="mds-court-stage mds-cat-${catSlug} ${isLive ? 'is-live-court' : ''}">
            <div class="mds-court-hud" aria-label="Pista y horario del partido">
                <div class="mds-hud-chip mds-hud-court">
                    <span class="mds-hud-icon"><i class="fas fa-map-marker-alt"></i></span>
                    <div class="mds-hud-copy">
                        <span class="mds-hud-label">PISTA</span>
                        <strong class="mds-hud-value">${safeHtml(match.court || 'Por definir')}</strong>
                    </div>
                </div>
                <div class="mds-hud-divider" aria-hidden="true"></div>
                <div class="mds-hud-chip mds-hud-time">
                    <span class="mds-hud-icon"><i class="far fa-clock"></i></span>
                    <div class="mds-hud-copy">
                        <span class="mds-hud-label">${isLive ? 'EN DIRECTO' : 'HORA'}</span>
                        <strong class="mds-hud-value">${safeHtml(match.time || 'Por definir')}</strong>
                    </div>
                </div>
            </div>

            <div class="mds-scoreboard mds-padel-court ${isLive ? 'is-live-court' : ''}" id="mds-title">
                <div class="padel-court-lines" aria-hidden="true">
                    <span class="pcl-service-top"></span>
                    <span class="pcl-center-top"></span>
                    <span class="pcl-service-bottom"></span>
                    <span class="pcl-center-bottom"></span>
                    <span class="pcl-glass-glare"></span>
                </div>

                <div class="mds-team-row mds-team-a mds-court-half ${winA ? 'is-winner' : ''}">
                    <div class="mds-team-info">
                        <span class="mds-team-side-tag"><i class="fas fa-circle-dot"></i> PAREJA 1 · CAMPO A</span>
                        <strong>${winA ? '🏆 ' : ''}${safeHtml(match.teamA)}</strong>
                        ${statsA ? `<span class="mds-team-stats">${posA}º grupo · ${statsA.points} pts · ${statsA.won}V-${statsA.lost}D (${statsA.diff >= 0 ? '+' + statsA.diff : statsA.diff} dif)</span>` : ''}
                    </div>
                    <div class="mds-score-box ${winA ? 'is-win' : (isLive ? 'is-live' : '')}">${isFin || isLive ? sA : '–'}</div>
                </div>

                <div class="mds-vs-divider mds-court-net">
                    <span class="net-post net-post-left" aria-hidden="true"></span>
                    <span class="net-mesh" aria-hidden="true"></span>
                    <span class="net-ball-vs">🎾 VS</span>
                    <span class="net-post net-post-right" aria-hidden="true"></span>
                </div>

                <div class="mds-team-row mds-team-b mds-court-half ${winB ? 'is-winner' : ''}">
                    <div class="mds-team-info">
                        <span class="mds-team-side-tag"><i class="fas fa-circle-dot"></i> PAREJA 2 · CAMPO B</span>
                        <strong>${winB ? '🏆 ' : ''}${safeHtml(match.teamB)}</strong>
                        ${statsB ? `<span class="mds-team-stats">${posB}º grupo · ${statsB.points} pts · ${statsB.won}V-${statsB.lost}D (${statsB.diff >= 0 ? '+' + statsB.diff : statsB.diff} dif)</span>` : ''}
                    </div>
                    <div class="mds-score-box ${winB ? 'is-win' : (isLive ? 'is-live' : '')}">${isFin || isLive ? sB : '–'}</div>
                </div>
            </div>
        </div>

        <div class="mds-actions-grid">
            ${isFin ? `
                <button type="button" class="mds-btn mds-btn-primary" onclick="shareMatchCard(${match.id})">
                    <i class="fas fa-share-alt"></i> Compartir Story 9:16
                </button>
            ` : (match.time && match.time !== 'TBD' ? `
                <button type="button" class="mds-btn mds-btn-primary" onclick="downloadMatchCalendarReminder(${match.id})">
                    <i class="far fa-calendar-plus"></i> Añadir recordatorio al móvil
                </button>
            ` : '')}
            ${match.group ? `
                <button type="button" class="mds-btn mds-btn-blue" onclick="closeMatchDetailSheet(); goToMyGroup('${safeHtml(match.category)}');">
                    <i class="fas fa-list-ol"></i> Ver clasificación ${safeHtml(match.category)}
                </button>
            ` : `
                <button type="button" class="mds-btn mds-btn-blue" onclick="closeMatchDetailSheet(); goToMyPlayoffs('${safeHtml(match.category)}');">
                    <i class="fas fa-sitemap"></i> Ver cuadro eliminatorio
                </button>
            `}
            ${canPickA ? `
                <button type="button" class="mds-btn mds-btn-follow-a" onclick="setMyFavoriteTeam('${safeHtml(match.teamA).replace(/'/g, "\\'")}'); closeMatchDetailSheet(); switchDashboardTab('hub');">
                    <i class="fas fa-star"></i> Seguir a ${safeHtml(match.teamA.split('/')[0].trim())}
                </button>
            ` : ''}
            ${canPickB ? `
                <button type="button" class="mds-btn mds-btn-follow-b" onclick="setMyFavoriteTeam('${safeHtml(match.teamB).replace(/'/g, "\\'")}'); closeMatchDetailSheet(); switchDashboardTab('hub');">
                    <i class="fas fa-star"></i> Seguir a ${safeHtml(match.teamB.split('/')[0].trim())}
                </button>
            ` : ''}
        </div>
    `;

    window.__openMatchDetailId = match.id;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeMatchDetailSheet() {
    window.__openMatchDetailId = null;
    const modal = document.getElementById('match-detail-sheet');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}
window.openMatchDetailSheet = openMatchDetailSheet;
window.closeMatchDetailSheet = closeMatchDetailSheet;

// --- COMPARTIR APP OFICIAL CON OTROS JUGADORES ---
function shareOfficialApp() {
    triggerHaptic(12);
    const url = window.location.origin + window.location.pathname;
    const text = '🎾 Sigue los horarios, pistas y resultados en vivo del 5º OPEN SOMOSPÁDEL BCN desde el móvil:';
    if (navigator.share) {
        navigator.share({ title: '5º OPEN SOMOSPÁDEL BCN', text, url }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(`${text}\n${url}`)
            .then(() => showToast('Enlace oficial copiado para compartir por WhatsApp', 'success', 3000));
    }
}
window.shareOfficialApp = shareOfficialApp;

// Cerrar cualquier panel o modal con la tecla Escape + restaurar pestaña desde URL hash
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeQuickPlayerSearch();
        closeMatchDetailSheet();
        closeMobileMenu();
        if (window.padelBot && window.padelBot.isOpen) window.padelBot.closeWindow();
    }
});

window.addEventListener('DOMContentLoaded', () => {
    // Delegación global infalible para seleccionar pareja (selects, botones data-pick-team y buscador en Inicio)
    document.addEventListener('change', (ev) => {
        const sel = ev.target && ev.target.closest ? ev.target.closest('#my-team-select, #hub-direct-team-select') : null;
        if (sel && sel.value) {
            setMyFavoriteTeam(sel.value);
        }
    });

    document.addEventListener('input', (ev) => {
        const inp = ev.target;
        if (inp && inp.id === 'hub-team-search') {
            filterHubTeams(inp.value);
        }
    });

    document.addEventListener('click', (ev) => {
        const pickEl = ev.target && ev.target.closest ? ev.target.closest('[data-pick-team]') : null;
        if (pickEl) {
            const team = pickEl.getAttribute('data-pick-team');
            if (team) {
                setMyFavoriteTeam(team);
                if (pickEl.getAttribute('data-close-qsm') === '1') {
                    closeQuickPlayerSearch();
                }
            }
        }
    });

    // Inicializar mapa de estado de partidos para alertas sin falsos positivos al cargar
    if (tournamentData && Array.isArray(tournamentData.matches)) {
        const fav = localStorage.getItem('somospadel_my_team');
        if (fav) {
            tournamentData.matches
                .filter(m => m.teamA === fav || m.teamB === fav)
                .forEach(m => prevMyMatchStatusMap.set(m.id, m.status));
        }
    }

    // Restaurar pestaña directa si la URL incluye #schedule, #standings, #playoffs, etc.
    const hashTab = (window.location.hash || '').replace('#', '').trim();
    if (hashTab && ['hub', 'standings', 'matches', 'schedule', 'playoffs', 'stats', 'rules'].includes(hashTab)) {
        switchDashboardTab(hashTab, false);
    }

    if (localStorage.getItem('somospadel_ticker_collapsed') === '1') {
        const ticker = document.getElementById('results-ticker');
        const btn = document.getElementById('ticker-toggle-btn');
        if (ticker) ticker.classList.add('ticker-collapsed');
        if (btn) btn.innerHTML = '<i class="fas fa-chevron-up"></i>';
    }
    if (window.isFirebaseActive && window.db) {
        if (window.location.pathname.includes('admin.html')) {
            window.db.ref(`${FIREBASE_EVENT_ROOT}/timer`).on('value', snap => {
                adminTimerState = snap.val();
                renderAdminTimerDisplay();
            });
        } else {
            window.db.ref(`${FIREBASE_EVENT_ROOT}/timer`).on('value', snap => {
                playerTimerState = snap.val();
                renderPlayerTimerBar();
            });
            window.db.ref(`${FIREBASE_EVENT_ROOT}/announcement`).on('value', snap => {
                const ann = snap.val();
                const el = document.getElementById('player-live-announcement');
                if (!el) return;
                if (ann && ann.text) {
                    el.innerHTML = `<i class="fas fa-bullhorn"></i> <span>${safeHtml(ann.text)}</span>`;
                    el.style.display = 'flex';
                } else {
                    el.style.display = 'none';
                }
            });
        }
    }

    // --- ENLACE DIRECTO ?team=... Y ONBOARDING ULTRA-RÁPIDO PARA JUGADORES ---
    if (!/admin\.html|tv\.html/i.test(window.location.pathname)) {
        try {
            const params = new URLSearchParams(window.location.search);
            const urlTeam = params.get('team');
            if (urlTeam && urlTeam.trim()) {
                localStorage.removeItem('somospadel_spectator_mode');
                localStorage.setItem('somospadel_my_team', urlTeam.trim());
                setTimeout(() => {
                    if (typeof renderPlayerHub === 'function') renderPlayerHub();
                    if (typeof syncTabsToFavoriteTeam === 'function') syncTabsToFavoriteTeam(true);
                }, 400);
            } else {
                const hasTeam = !!localStorage.getItem('somospadel_my_team');
                const isSpec = localStorage.getItem('somospadel_spectator_mode') === '1';
                const dismissed = sessionStorage.getItem('somospadel_onboard_seen') === '1';
                if (!hasTeam && !isSpec && !dismissed) {
                    setTimeout(openQuickOnboardingModal, 900);
                }
            }
        } catch (_) {}
    }
});

// =========================================================================
// EXPERIENCIA JUGADOR PRO: WHATSAPP A MI PAREJA + ONBOARDING 5 SEGUNDOS
// =========================================================================
function notifyMyPartnerWhatsApp(matchId) {
    const matches = (window.tournamentData && window.tournamentData.matches) || [];
    const m = matches.find(x => String(x.id) === String(matchId));
    if (!m) return;
    const fav = localStorage.getItem('somospadel_my_team') || m.teamA;
    const rival = m.teamA === fav ? m.teamB : m.teamA;
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?team=${encodeURIComponent(fav)}`;
    const msg = `🎾 ¡Nos toca jugar en el *5º OPEN SOMOSPÁDEL BCN*!\n⏰ Hora: *${m.time || 'Por confirmar'}*\n📍 Pista: *${m.court || 'Por confirmar'}*\n🆚 Rivales: *${rival}*\n📲 Sigue nuestros partidos en directo: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
}
window.notifyMyPartnerWhatsApp = notifyMyPartnerWhatsApp;

function openQuickOnboardingModal() {
    if (/admin\.html|tv\.html/i.test(window.location.pathname)) return;
    if (document.getElementById('sp-onboard-modal')) return;
    const teams = typeof getAllUniqueTeams === 'function' ? getAllUniqueTeams() : [];
    if (!teams.length) return;

    const modal = document.createElement('div');
    modal.id = 'sp-onboard-modal';
    modal.className = 'sp-onboard-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Encuentra tu pareja');
    modal.innerHTML = `
        <div class="sp-onboard-card">
            <div class="sp-onboard-badge">🎾 5º OPEN SOMOSPÁDEL BCN</div>
            <h3>¿Juegas hoy? Encuentra tu pista en 3 segundos</h3>
            <p>Escribe tu nombre o el de tu pareja para ver tus horarios, pistas y clasificación al instante.</p>
            <div class="sp-onboard-input-wrap">
                <i class="fas fa-search"></i>
                <input type="search" id="sp-onboard-input" placeholder="Ej: Alex, Marta, Carlos..." autocomplete="off" />
            </div>
            <div id="sp-onboard-results" class="sp-onboard-results"></div>
            <div class="sp-onboard-footer">
                <button type="button" class="sp-onboard-spec-btn" onclick="dismissQuickOnboarding(true)">
                    <i class="fas fa-eye"></i> Solo mirar (Modo Espectador)
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const input = document.getElementById('sp-onboard-input');
    const results = document.getElementById('sp-onboard-results');

    const renderList = (q) => {
        const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const nq = norm(q).trim();
        const filtered = nq
            ? teams.filter(t => norm(t.name).includes(nq) || norm(t.category).includes(nq)).slice(0, 6)
            : teams.slice(0, 5);
        if (!filtered.length) {
            results.innerHTML = '<div class="sp-onboard-empty">No encontramos ninguna pareja con ese nombre.</div>';
            return;
        }
        results.innerHTML = filtered.map(t => `
            <button type="button" class="sp-onboard-item" onclick="selectOnboardingTeam('${safeHtml(t.name).replace(/'/g, "\\'")}')">
                <div>
                    <strong>${safeHtml(t.name)}</strong>
                    <span>${safeHtml(t.category)}${t.group ? ` · Grupo ${safeHtml(t.group)}` : ''}</span>
                </div>
                <i class="fas fa-chevron-right"></i>
            </button>
        `).join('');
    };

    input.addEventListener('input', (e) => renderList(e.target.value));
    renderList('');
    setTimeout(() => input && input.focus(), 120);
}
window.openQuickOnboardingModal = openQuickOnboardingModal;

function selectOnboardingTeam(teamName) {
    sessionStorage.setItem('somospadel_onboard_seen', '1');
    const modal = document.getElementById('sp-onboard-modal');
    if (modal) modal.remove();
    if (typeof selectMyFavoriteTeam === 'function') {
        selectMyFavoriteTeam(teamName);
    } else {
        localStorage.removeItem('somospadel_spectator_mode');
        localStorage.setItem('somospadel_my_team', teamName);
        if (typeof renderPlayerHub === 'function') renderPlayerHub();
    }
}
window.selectOnboardingTeam = selectOnboardingTeam;

function dismissQuickOnboarding(asSpectator = false) {
    sessionStorage.setItem('somospadel_onboard_seen', '1');
    const modal = document.getElementById('sp-onboard-modal');
    if (modal) modal.remove();
    if (asSpectator && typeof setSpectatorMode === 'function') {
        setSpectatorMode();
    }
}
window.dismissQuickOnboarding = dismissQuickOnboarding;


// ============================================================================
// CRÓNICA GLOBAL DEL TORNEO (WHATSAPP + INSTAGRAM + STORY 9:16)
// ============================================================================
function buildTournamentChronicleData() {
    const matches = Array.isArray(tournamentData?.matches) ? tournamentData.matches : [];
    const total = matches.length;
    const finished = matches.filter(m => m.status === 'finished');
    const live = matches.filter(m => m.status === 'live');
    const pending = matches.filter(m => m.status !== 'finished' && m.status !== 'live');
    const pct = total > 0 ? Math.round((finished.length / total) * 100) : 0;

    let totalGames = 0;
    let closestMatch = null;
    let closestDiff = 999;
    let biggestWin = null;
    let biggestDiff = -1;
    const teamTotals = {};

    finished.forEach(m => {
        const a = parseInt(m.scoreA) || 0;
        const b = parseInt(m.scoreB) || 0;
        totalGames += a + b;
        const diff = Math.abs(a - b);
        if (diff < closestDiff) { closestDiff = diff; closestMatch = m; }
        if (diff > biggestDiff) { biggestDiff = diff; biggestWin = m; }

        if (m.teamA) {
            teamTotals[m.teamA] = teamTotals[m.teamA] || { name: m.teamA, gf: 0, ga: 0, played: 0, won: 0, cat: m.category };
            teamTotals[m.teamA].gf += a;
            teamTotals[m.teamA].ga += b;
            teamTotals[m.teamA].played += 1;
            if (a > b) teamTotals[m.teamA].won += 1;
        }
        if (m.teamB) {
            teamTotals[m.teamB] = teamTotals[m.teamB] || { name: m.teamB, gf: 0, ga: 0, played: 0, won: 0, cat: m.category };
            teamTotals[m.teamB].gf += b;
            teamTotals[m.teamB].ga += a;
            teamTotals[m.teamB].played += 1;
            if (b > a) teamTotals[m.teamB].won += 1;
        }
    });

    const avgGames = finished.length > 0 ? (totalGames / finished.length).toFixed(1) : '0.0';
    const allTeamsList = Object.values(teamTotals);
    const topAttack = allTeamsList.slice().sort((x, y) => y.gf - x.gf)[0] || null;
    const topDefense = allTeamsList.filter(t => t.played >= 2).sort((x, y) => (x.ga / x.played) - (y.ga / y.played))[0] || null;

    const filledBlocks = Math.round(pct / 10);
    const progressBarEmoji = '🟩'.repeat(filledBlocks) + '⬜'.repeat(Math.max(0, 10 - filledBlocks));

    const cats = [...new Set(matches.map(m => m.category).filter(Boolean))];
    const categoryStats = cats.map(cat => {
        const cm = matches.filter(m => m.category === cat);
        const cf = cm.filter(m => m.status === 'finished');
        const cl = cm.filter(m => m.status === 'live');
        const cGames = cf.reduce((sum, m) => sum + (parseInt(m.scoreA) || 0) + (parseInt(m.scoreB) || 0), 0);
        return {
            name: cat,
            total: cm.length,
            finished: cf.length,
            live: cl.length,
            pct: cm.length > 0 ? Math.round((cf.length / cm.length) * 100) : 0,
            games: cGames
        };
    });
    const leaders = [];
    cats.forEach(cat => {
        const catGroups = [...new Set(matches.filter(m => m.category === cat && m.group).map(m => m.group))];
        let best = null;
        catGroups.forEach(g => {
            const st = typeof getStandings === 'function' ? getStandings(cat, g) : [];
            if (st.length && (!best || st[0].points > best.points || (st[0].points === best.points && st[0].diff > best.diff))) {
                best = { ...st[0], group: g };
            }
        });
        if (best && best.played > 0) {
            leaders.push({ category: cat, team: best.name, points: best.points, won: best.won, played: best.played, diff: best.diff, group: best.group });
        }
    });

    const waLines = [
        `🎾🏆 *CRÓNICA OFICIAL · TORNEO SOMOSPADEL BCN* 🔥`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `📊 *PROGRESO DEL TORNEO*`,
        `${progressBarEmoji} *${pct}%*`,
        `✅ Finalizados: *${finished.length}* | 🔴 En juego: *${live.length}* | 🕒 Pendientes: *${pending.length}*`,
        `🎯 Total juegos en pista: *${totalGames}* (media *${avgGames}* juegos/partido)`,
        `🏟️ Categorías activas: *${cats.length}*`
    ];

    if (leaders.length) {
        waLines.push(``, `👑 *LÍDERES POR CATEGORÍA*`);
        leaders.forEach(l => {
            waLines.push(`🥇 *${l.category}* (G.${l.group}): *${l.team}* — ${l.points} pts · ${l.won}/${l.played}V (${l.diff >= 0 ? '+' : ''}${l.diff} dif)`);
        });
    }

    waLines.push(``, `🔥 *RÉCORDS Y DESTACADOS*`);
    if (topAttack) waLines.push(`🚀 *Pareja más anotadora:* ${topAttack.name} (*${topAttack.gf} juegos* a favor)`);
    if (topDefense) waLines.push(`🛡️ *Muro defensivo:* ${topDefense.name} (solo *${(topDefense.ga / topDefense.played).toFixed(1)}* juegos/partido)`);
    if (closestMatch) waLines.push(`⚡ *Duelo más igualado:* ${closestMatch.teamA} *${closestMatch.scoreA}-${closestMatch.scoreB}* ${closestMatch.teamB} (${closestMatch.category})`);
    if (biggestWin && biggestDiff >= 3) waLines.push(`💥 *Victoria más contundente:* ${biggestWin.teamA} *${biggestWin.scoreA}-${biggestWin.scoreB}* ${biggestWin.teamB} (${biggestWin.category})`);

    waLines.push(``, `📲 *¡Sigue clasificaciones, pistas y horarios en directo!* 🎾`);

    const igLines = [
        `🎾🔥 ¡CRÓNICA EN DIRECTO DEL TORNEO SOMOSPADEL BCN! 🏆✨`,
        ``,
        `📊 Progreso: ${progressBarEmoji} ${pct}%`,
        `✅ ${finished.length}/${total} partidos jugados · 🎯 ${totalGames} juegos disputados (${avgGames}/partido)${live.length ? ` · 🔴 ${live.length} en pista ahora` : ''}`,
        ``
    ];
    if (leaders.length) {
        igLines.push(`👑 LÍDERES EN LO MÁS ALTO:`);
        leaders.forEach(l => {
            igLines.push(`🥇 ${l.category}: ${l.team} (${l.points} pts · ${l.diff >= 0 ? '+' : ''}${l.diff} dif)`);
        });
        igLines.push(``);
    }
    if (topAttack) igLines.push(`🚀 Más anotadores: ${topAttack.name} (${topAttack.gf} juegos)`);
    if (topDefense) igLines.push(`🛡️ Mejor defensa: ${topDefense.name}`);
    if (closestMatch) igLines.push(`⚡ Partido de infarto: ${closestMatch.teamA} ${closestMatch.scoreA}-${closestMatch.scoreB} ${closestMatch.teamB}`);
    igLines.push(``, `👇 ¿Qué pareja se lleva el trofeo hoy? ¡Menciona a tu compi! 🎾🔥`, ``, `#SomosPadelBCN #PadelBarcelona #TorneoPadel #PadelLovers #PadelTime #PadelCatalunya`);

    const pressHeadline = finished.length === 0
        ? 'Arranca el 5º Open SomosPádel Barcelona con las pistas listas para el espectáculo'
        : (pct >= 90
            ? 'Recta final de infarto en el 5º Open SomosPádel Barcelona'
            : (leaders[0]
                ? `${leaders[0].team} marca el ritmo en un vibrante 5º Open SomosPádel BCN`
                : 'El 5º Open SomosPádel Barcelona coge velocidad con grandes duelos en pista'));

    const pressParagraphs = [
        `📰 ${pressHeadline.toUpperCase()}`,
        ``,
        `El 5º Open SomosPádel Barcelona avanza con fuerza y alcanza ya el ${pct}% de su programa oficial, con ${finished.length} de los ${total} partidos completados y un total de ${totalGames} juegos disputados en pista (una media de ${avgGames} juegos por encuentro).${live.length > 0 ? ` En este mismo instante hay ${live.length} partido(s) en juego.` : ''}`
    ];
    if (leaders.length) {
        const leaderSummary = leaders.map(l => `${l.team} en ${l.category} (${l.points} pts)`).join(', ');
        pressParagraphs.push(``, `En la lucha por las plazas de playoff destacan en lo más alto de la tabla: ${leaderSummary}.`);
    }
    const highlights = [];
    if (topAttack) highlights.push(`el poder ofensivo de ${topAttack.name} (${topAttack.gf} juegos a favor)`);
    if (closestMatch) highlights.push(`la emoción del duelo ${closestMatch.teamA} ${closestMatch.scoreA}-${closestMatch.scoreB} ${closestMatch.teamB} (${closestMatch.category})`);
    if (biggestWin && biggestDiff >= 3) highlights.push(`la autoridad de ${biggestWin.teamA} ${biggestWin.scoreA}-${biggestWin.scoreB} ${biggestWin.teamB}`);
    if (highlights.length) {
        pressParagraphs.push(``, `Entre los momentos más comentados de la jornada sobresalen ${highlights.join('; ')}.`);
    }
    pressParagraphs.push(``, `Toda la clasificación, horarios y pistas en directo siguen actualizándose minuto a minuto en la App Oficial de SomosPádel Barcelona.`);

    return {
        total,
        finishedCount: finished.length,
        liveCount: live.length,
        pendingCount: pending.length,
        pct,
        totalGames,
        avgGames,
        categoryStats,
        leaders,
        topAttack,
        topDefense,
        closestMatch,
        biggestWin,
        pressHeadline,
        waText: waLines.join('\n'),
        igText: igLines.join('\n'),
        pressText: pressParagraphs.join('\n')
    };
}

function buildChronicleLiveChartsHtml(data) {
    const catRows = (data.categoryStats || []).map(c => `
        <div class="chronicle-cat-row">
            <div class="chronicle-cat-meta">
                <strong>${c.name}</strong>
                <span>${c.finished}/${c.total} partidos · ${c.games} juegos · <b>${c.pct}%</b></span>
            </div>
            <div class="chronicle-bar-track">
                <div class="chronicle-bar-fill" style="width:${Math.max(c.pct, c.finished > 0 ? 6 : 0)}%;"></div>
            </div>
        </div>
    `).join('');

    return `
        <div class="chronicle-live-charts">
            <div class="chronicle-chart-head">
                <span><i class="fas fa-chart-bar"></i> GRÁFICO EN VIVO · PROGRESO POR CATEGORÍA</span>
                <span class="chronicle-chart-pill">${data.pct}% GLOBAL</span>
            </div>
            <div class="chronicle-global-bar">
                <div class="chronicle-global-fill" style="width:${Math.max(data.pct, data.finishedCount > 0 ? 4 : 0)}%;"></div>
            </div>
            <div class="chronicle-cat-list">
                ${catRows || '<div style="font-size:0.82rem;color:#94a3b8;">Sin categorías registradas aún.</div>'}
            </div>
        </div>
    `;
}

function renderAdminChronicleSection() {
    const container = document.getElementById('admin-chronicle-view');
    if (!container) return;
    const data = buildTournamentChronicleData();
    window.__chronicleData = data;
    const mode = window.__chronicleMode || 'wa';

    container.innerHTML = `
        <div class="chronicle-modal-card chronicle-pro-card" style="max-width:100%; max-height:none;">
            <div class="chronicle-modal-head">
                <h3><i class="fas fa-newspaper"></i> Crónica Global · Gráfico, Texto y Prensa</h3>
                <button type="button" class="hdr-btn" onclick="renderAdminChronicleSection()" title="Actualizar con los últimos resultados">
                    <i class="fas fa-sync-alt"></i> Actualizar datos
                </button>
            </div>

            <div class="chronicle-kpi-grid">
                <div class="chronicle-kpi-box">
                    <div class="chronicle-kpi-val">${data.pct}%</div>
                    <div class="chronicle-kpi-lbl">COMPLETADO (${data.finishedCount}/${data.total})</div>
                </div>
                <div class="chronicle-kpi-box">
                    <div class="chronicle-kpi-val">${data.totalGames}</div>
                    <div class="chronicle-kpi-lbl">JUEGOS EN PISTA</div>
                </div>
                <div class="chronicle-kpi-box">
                    <div class="chronicle-kpi-val">${data.avgGames}</div>
                    <div class="chronicle-kpi-lbl">MEDIA / PARTIDO</div>
                </div>
                <div class="chronicle-kpi-box ${data.liveCount > 0 ? 'is-live' : ''}">
                    <div class="chronicle-kpi-val">${data.liveCount}</div>
                    <div class="chronicle-kpi-lbl">EN JUEGO AHORA</div>
                </div>
            </div>

            ${buildChronicleLiveChartsHtml(data)}

            <div class="chronicle-tabs">
                <button type="button" class="chronicle-tab-btn ${mode === 'wa' ? 'active' : ''}" data-mode="wa" onclick="switchChronicleMode('wa')">
                    <i class="fab fa-whatsapp"></i> WhatsApp
                </button>
                <button type="button" class="chronicle-tab-btn ${mode === 'ig' ? 'active' : ''}" data-mode="ig" onclick="switchChronicleMode('ig')">
                    <i class="fab fa-instagram"></i> Instagram
                </button>
                <button type="button" class="chronicle-tab-btn ${mode === 'press' ? 'active' : ''}" data-mode="press" onclick="switchChronicleMode('press')">
                    <i class="fas fa-pen-nib"></i> Crónica Prensa
                </button>
            </div>

            <textarea id="chronicle-textarea" class="chronicle-textarea" style="min-height:260px;"></textarea>

            <div class="chronicle-actions">
                <button type="button" class="chronicle-act-btn is-wa" onclick="shareChronicleWhatsApp()">
                    <i class="fab fa-whatsapp"></i> Enviar por WhatsApp
                </button>
                <button type="button" class="chronicle-act-btn is-copy" onclick="copyChronicleText()">
                    <i class="fas fa-copy"></i> Copiar texto
                </button>
                <button type="button" class="chronicle-act-btn is-info" onclick="downloadChronicleInfographicImage()">
                    <i class="fas fa-chart-pie"></i> Infografía 4:5 (Gráfico + Crónica)
                </button>
                <button type="button" class="chronicle-act-btn is-ig" onclick="downloadChronicleInstagramImage()">
                    <i class="fab fa-instagram"></i> Story 9:16 con Gráficos (PNG)
                </button>
            </div>
        </div>
    `;

    const ta = document.getElementById('chronicle-textarea');
    if (ta) ta.value = mode === 'ig' ? data.igText : (mode === 'press' ? data.pressText : data.waText);
}

function openTournamentChronicleModal() {
    if (!document.body.classList.contains('admin-page')) return;
    closeTournamentChronicleModal();
    const data = buildTournamentChronicleData();
    window.__chronicleData = data;
    window.__chronicleMode = 'wa';

    const overlay = document.createElement('div');
    overlay.id = 'chronicle-modal-overlay';
    overlay.className = 'chronicle-modal-overlay';
    overlay.onclick = (e) => { if (e.target === overlay) closeTournamentChronicleModal(); };

    overlay.innerHTML = `
        <div class="chronicle-modal-card" role="dialog" aria-modal="true" aria-label="Crónica Global del Torneo">
            <div class="chronicle-modal-head">
                <h3><i class="fas fa-newspaper"></i> Crónica Global del Torneo (Admin)</h3>
                <button type="button" class="pro-sheet-close" onclick="closeTournamentChronicleModal()" aria-label="Cerrar">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="chronicle-tabs">
                <button type="button" class="chronicle-tab-btn active" data-mode="wa" onclick="switchChronicleMode('wa')">
                    <i class="fab fa-whatsapp"></i> Formato WhatsApp
                </button>
                <button type="button" class="chronicle-tab-btn" data-mode="ig" onclick="switchChronicleMode('ig')">
                    <i class="fab fa-instagram"></i> Formato Instagram
                </button>
            </div>
            <textarea id="chronicle-textarea" class="chronicle-textarea"></textarea>
            <div class="chronicle-actions">
                <button type="button" class="chronicle-act-btn is-wa" onclick="shareChronicleWhatsApp()">
                    <i class="fab fa-whatsapp"></i> Enviar por WhatsApp
                </button>
                <button type="button" class="chronicle-act-btn is-copy" onclick="copyChronicleText()">
                    <i class="fas fa-copy"></i> Copiar texto
                </button>
                <button type="button" class="chronicle-act-btn is-ig" onclick="downloadChronicleInstagramImage()">
                    <i class="fab fa-instagram"></i> Descargar Story 9:16 con Gráficos (PNG)
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    document.getElementById('chronicle-textarea').value = data.waText;
}

function closeTournamentChronicleModal() {
    const el = document.getElementById('chronicle-modal-overlay');
    if (el) el.remove();
}

function switchChronicleMode(mode) {
    window.__chronicleMode = mode;
    const data = window.__chronicleData;
    const ta = document.getElementById('chronicle-textarea');
    if (ta && data) {
        ta.value = mode === 'ig' ? data.igText : (mode === 'press' ? data.pressText : data.waText);
    }
    document.querySelectorAll('.chronicle-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
}

function downloadChronicleInfographicImage() {
    const data = window.__chronicleData || buildTournamentChronicleData();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // Fondo Obsidian Premier Pro
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#070c16');
    bg.addColorStop(0.55, '#0b111d');
    bg.addColorStop(1, '#121d33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Marco fino Volt
    ctx.strokeStyle = 'rgba(204, 255, 0, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1008, 1278);

    // Cabecera
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ccff00';
    ctx.font = '900 38px Outfit, sans-serif';
    ctx.fillText('5º OPEN SOMOSPÁDEL BCN', 72, 118);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 24px Outfit, sans-serif';
    ctx.fillText('INFOGRAFÍA OFICIAL · GRÁFICO + CRÓNICA EN DIRECTO', 72, 158);

    // 4 KPIs
    const kpis = [
        { val: `${data.pct}%`, lbl: `COMPLETADO (${data.finishedCount}/${data.total})` },
        { val: `${data.totalGames}`, lbl: 'JUEGOS EN PISTA' },
        { val: `${data.avgGames}`, lbl: 'MEDIA / PARTIDO' },
        { val: `${data.liveCount}`, lbl: 'EN JUEGO AHORA' }
    ];
    kpis.forEach((k, idx) => {
        const x = 72 + idx * 238;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(x, 195, 222, 120);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 195, 222, 120);

        ctx.textAlign = 'center';
        ctx.fillStyle = idx === 3 && data.liveCount > 0 ? '#fb7185' : '#ccff00';
        ctx.font = '900 46px Outfit, sans-serif';
        ctx.fillText(k.val, x + 111, 258);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 16px Outfit, sans-serif';
        ctx.fillText(k.lbl, x + 111, 294);
    });

    // Gráfico de barras por categoría
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px Outfit, sans-serif';
    ctx.fillText('PROGRESO POR CATEGORÍA', 72, 385);

    const cats = (data.categoryStats || []).slice(0, 5);
    cats.forEach((c, idx) => {
        const y = 418 + idx * 78;
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 22px Outfit, sans-serif';
        ctx.fillText(`${c.name}  (${c.finished}/${c.total} · ${c.games} juegos)`, 72, y + 20);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#ccff00';
        ctx.font = '900 22px Outfit, sans-serif';
        ctx.fillText(`${c.pct}%`, 1008, y + 20);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(72, y + 34, 936, 18);
        ctx.fillStyle = '#ccff00';
        ctx.fillRect(72, y + 34, Math.max(936 * (c.pct / 100), c.finished > 0 ? 18 : 0), 18);
    });

    // Bloque Crónica
    const boxY = 840;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(72, boxY, 936, 390);
    ctx.fillStyle = '#ccff00';
    ctx.fillRect(72, boxY, 8, 390);

    ctx.fillStyle = '#ccff00';
    ctx.font = '900 22px Outfit, sans-serif';
    ctx.fillText('CRÓNICA DEL TORNEO', 104, boxY + 46);

    const wrapText = (text, x, y, maxWidth, lineHeight, maxLines) => {
        const words = String(text || '').split(/\s+/);
        let line = '';
        let lines = 0;
        for (let i = 0; i < words.length; i++) {
            const test = line ? line + ' ' + words[i] : words[i];
            if (ctx.measureText(test).width > maxWidth && line) {
                ctx.fillText(line, x, y + lines * lineHeight);
                line = words[i];
                lines++;
                if (lines >= maxLines) return;
            } else {
                line = test;
            }
        }
        if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
    };

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Outfit, sans-serif';
    wrapText(data.pressHeadline || 'Crónica en directo SomosPádel BCN', 104, boxY + 92, 876, 36, 2);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 23px Outfit, sans-serif';
    const summaryBody = (data.pressText || '').split('\n').filter(l => l.trim() && !l.startsWith('📰')).join(' ');
    wrapText(summaryBody, 104, boxY + 184, 876, 34, 5);

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px Outfit, sans-serif';
    ctx.fillText('#SomosPadelBCN · App Oficial 5º Open SomosPádel Barcelona', 540, 1285);

    const a = document.createElement('a');
    a.download = `SomosPadelBCN_Infografia_Cronica.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    if (typeof showToast === 'function') showToast('Infografía 4:5 (Gráfico + Crónica) descargada', 'success');
}

function shareChronicleWhatsApp() {
    const ta = document.getElementById('chronicle-textarea');
    const text = ta ? ta.value : (window.__chronicleData?.waText || '');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

function copyChronicleText() {
    const ta = document.getElementById('chronicle-textarea');
    const text = ta ? ta.value : '';
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
        if (typeof showToast === 'function') showToast('Crónica copiada al portapapeles', 'success');
    }).catch(() => {
        ta.select();
        document.execCommand('copy');
    });
}

function downloadChronicleInstagramImage() {
    const data = window.__chronicleData || buildTournamentChronicleData();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#091126');
    grad.addColorStop(0.45, '#1e3a8a');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Franja volt superior
    ctx.fillStyle = '#ccff00';
    ctx.fillRect(0, 0, 1080, 22);

    ctx.fillStyle = '#ccff00';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('🎾 SOMOSPADEL BCN · CRÓNICA OFICIAL', 75, 118);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.fillText('ESTADÍSTICAS DEL', 75, 212);
    ctx.fillText('TORNEO EN VIVO 🏆', 75, 294);

    // Barra de progreso gráfica
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(75, 342, 930, 34);
    const barGrad = ctx.createLinearGradient(75, 0, 1005, 0);
    barGrad.addColorStop(0, '#38bdf8');
    barGrad.addColorStop(1, '#ccff00');
    ctx.fillStyle = barGrad;
    ctx.fillRect(75, 342, Math.max(24, Math.round(930 * (data.pct / 100))), 34);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 28px sans-serif';
    ctx.fillText(`📊 ${data.pct}% COMPLETADO (${data.finishedCount}/${data.total} PARTIDOS)`, 75, 418);

    // 4 Tarjetas KPI (2x2)
    const kpis = [
        { label: 'JUEGOS EN PISTA', val: `${data.totalGames} 🔥`, x: 75, y: 455 },
        { label: 'MEDIA / PARTIDO', val: `${data.avgGames} 🎯`, x: 555, y: 455 },
        { label: 'EN JUEGO AHORA', val: `${data.liveCount} 🔴`, x: 75, y: 615 },
        { label: 'PENDIENTES', val: `${data.pendingCount} 🕒`, x: 555, y: 615 }
    ];
    kpis.forEach(k => {
        ctx.fillStyle = 'rgba(255,255,255,0.11)';
        ctx.fillRect(k.x, k.y, 450, 138);
        ctx.fillStyle = '#ccff00';
        ctx.font = '900 56px sans-serif';
        ctx.fillText(k.val, k.x + 28, k.y + 78);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '800 24px sans-serif';
        ctx.fillText(k.label, k.x + 28, k.y + 118);
    });

    // Gráfico de barras de Líderes por Categoría
    let y = 825;
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('👑 LÍDERES POR CATEGORÍA', 75, y);
    y += 42;

    const topLeaders = data.leaders.length ? data.leaders.slice(0, 4) : [{ category: 'TORNEO', team: 'Fase de grupos en marcha', points: 0, diff: 0 }];
    const maxPts = Math.max(1, ...topLeaders.map(l => l.points || 1));
    topLeaders.forEach(l => {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(75, y, 930, 136);

        ctx.fillStyle = '#ccff00';
        ctx.font = '900 26px sans-serif';
        ctx.fillText(`🥇 ${String(l.category).toUpperCase()}`, 105, y + 40);

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 33px sans-serif';
        ctx.fillText(String(l.team).slice(0, 32), 105, y + 84);

        const barW = Math.max(60, Math.round(620 * ((l.points || 1) / maxPts)));
        ctx.fillStyle = barGrad;
        ctx.fillRect(105, y + 102, barW, 18);

        ctx.fillStyle = '#ccff00';
        ctx.font = '900 30px sans-serif';
        ctx.fillText(`${l.points} pts (${l.diff >= 0 ? '+' : ''}${l.diff})`, 755, y + 84);
        y += 154;
    });

    // Bloque de Récords Destacados
    y += 18;
    ctx.fillStyle = 'rgba(15,23,42,0.48)';
    ctx.fillRect(75, y, 930, 215);
    ctx.fillStyle = '#ccff00';
    ctx.font = '900 28px sans-serif';
    ctx.fillText('🔥 RÉCORDS DEL TORNEO', 105, y + 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px sans-serif';
    const rec1 = data.topAttack ? `🚀 Más anotadores: ${data.topAttack.name} (${data.topAttack.gf} juegos)` : '🚀 Torneo en plena acción';
    const rec2 = data.closestMatch ? `⚡ Duelo más igualado: ${data.closestMatch.teamA} ${data.closestMatch.scoreA}-${data.closestMatch.scoreB} ${data.closestMatch.teamB}` : '⚡ ¡Partidos vibrantes en todas las pistas!';
    ctx.fillText(rec1.slice(0, 56), 105, y + 110);
    ctx.fillText(rec2.slice(0, 56), 105, y + 166);

    ctx.fillStyle = '#ccff00';
    ctx.font = '800 30px sans-serif';
    ctx.fillText('#SomosPadelBCN · Clasificaciones y horarios en directo', 75, 1845);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'cronica-somospadel-bcn-story.png';
    a.click();
}


// =========================================================
// POP-UP Y BANNER PROMOCIONAL COMUNIDAD: LIT (-10€ DTO)
// =========================================================
const LIT_PROMO_CODE = 'LITXSomosPádelBCN';
const LIT_PROMO_URL = 'https://www.litsalt.com';
const LIT_PROMO_LAST_SHOWN_KEY = 'lit_promo_last_shown_ts_v2';
const LIT_PROMO_RESULTS_VISITS_KEY = 'lit_promo_results_visits_v2';
const LIT_PROMO_COOLDOWN_MS = 45 * 60 * 1000; // Mínimo 45 minutos entre apariciones

function openLitPromoModal() {
    const modal = document.getElementById('lit-promo-modal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    try {
        localStorage.setItem(LIT_PROMO_LAST_SHOWN_KEY, String(Date.now()));
    } catch (_) {}
}
window.openLitPromoModal = openLitPromoModal;

function closeLitPromoModal() {
    const modal = document.getElementById('lit-promo-modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    try {
        localStorage.setItem(LIT_PROMO_LAST_SHOWN_KEY, String(Date.now()));
    } catch (_) {}
}
window.closeLitPromoModal = closeLitPromoModal;

async function copyLitPromoCode(fromMainBtn = false) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(LIT_PROMO_CODE);
        } else {
            const ta = document.createElement('textarea');
            ta.value = LIT_PROMO_CODE;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        if (typeof showToast === 'function') {
            showToast(`Código ${LIT_PROMO_CODE} copiado (-10 € en LIT)`, 'success', 3200);
        } else {
            alert(`Código copiado: ${LIT_PROMO_CODE}`);
        }
    } catch (_) {
        if (typeof showToast === 'function') {
            showToast(`Tu código LIT: ${LIT_PROMO_CODE}`, 'info', 4000);
        }
    }

    if (fromMainBtn) {
        const litColab = getCollaboratorsList(false).find(c => c.id === 'fixed_lit');
        const link = litColab && litColab.url ? formatCollaboratorLink(litColab.url) : null;
        const targetUrl = (link && link.href) ? link.href : LIT_PROMO_URL;
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
}
window.copyLitPromoCode = copyLitPromoCode;

function shareLitPromoWhatsApp() {
    const text = `🎾 ¡10 € de descuento exclusivo en LIT para la comunidad Somos Pádel BCN!\n\nSin compra mínima · Compras únicas · No acumulable\n🔑 Código: ${LIT_PROMO_CODE}\n🌐 Web: ${LIT_PROMO_URL}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}
window.shareLitPromoWhatsApp = shareLitPromoWhatsApp;

let litPromoTimer = null;

function maybeTriggerLitPromoInResults() {
    if (!document.getElementById('lit-promo-modal')) return;
    if (litPromoTimer) clearTimeout(litPromoTimer);

    let lastShown = 0;
    let visits = 0;
    try {
        lastShown = Number(localStorage.getItem(LIT_PROMO_LAST_SHOWN_KEY) || 0);
        visits = Number(localStorage.getItem(LIT_PROMO_RESULTS_VISITS_KEY) || 0) + 1;
        localStorage.setItem(LIT_PROMO_RESULTS_VISITS_KEY, String(visits));
    } catch (_) {}

    // No salir de golpe la primera vez ni antes de 45 min desde la última vez
    if (Date.now() - lastShown < LIT_PROMO_COOLDOWN_MS) return;

    // Mostrar de vez en cuando (p. ej. cada 2 visitas a Resultados o 45% de probabilidad)
    if (visits > 1 && visits % 2 !== 0 && Math.random() > 0.45) return;

    litPromoTimer = setTimeout(() => {
        const matchesSection = document.getElementById('tab-matches');
        if (matchesSection && !matchesSection.classList.contains('active')) return;
        openLitPromoModal();
    }, 1400);
}

// Configurar cierre con Escape y disparo ocasional solo al entrar en la pestaña Resultados
(function initLitPromoInResults() {
    if (!document.getElementById('lit-promo-modal')) return;
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeLitPromoModal();
    });

    if (typeof window.switchDashboardTab === 'function' && !window.switchDashboardTab._litWrapped) {
        const originalSwitch = window.switchDashboardTab;
        const wrappedSwitch = function(tabName) {
            const res = originalSwitch.apply(this, arguments);
            if (tabName === 'matches') {
                maybeTriggerLitPromoInResults();
            } else if (litPromoTimer) {
                clearTimeout(litPromoTimer);
                litPromoTimer = null;
            }
            return res;
        };
        wrappedSwitch._litWrapped = true;
        window.switchDashboardTab = wrappedSwitch;
    }
})();
