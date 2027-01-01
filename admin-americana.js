// =========================================================================
// MÓDULO DEDICADO: AMERICANA DE CONSOLACIÓN (CONTROL INDEPENDIENTE EN ADMIN)
// =========================================================================
(function () {
    const STORAGE_KEY = 'somospadel_americana_v1';

    const AMERICANA_SCHEDULE = [
        { time: '16:10', end: '16:50', label: 'Ronda 1 · 16:10 a 16:50', courts: ['Pista 8', 'Pista 9'] },
        { time: '16:50', end: '17:20', label: 'Ronda 2 · 16:50 a 17:20', courts: ['Pista 7', 'Pista 8', 'Pista 9', 'Pista 10'] },
        { time: '17:20', end: '17:50', label: 'Ronda 3 · 17:20 a 17:50', courts: ['Pista 5', 'Pista 6', 'Pista 7', 'Pista 8', 'Pista 9', 'Pista 10'] },
        { time: '17:50', end: '18:20', label: 'Ronda 4 · 17:50 a 18:20', courts: ['Pista 5', 'Pista 6', 'Pista 7', 'Pista 8', 'Pista 9', 'Pista 10'] }
    ];

    let activeRoundTime = '16:10';

    function loadAmericanaState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.entries) && typeof parsed.slots === 'object') {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Error cargando estado de Americana:', e);
        }
        return { entries: [], slots: {} };
    }

    function saveAmericanaState(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Error guardando estado de Americana:', e);
        }
    }

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getSlotKey(time, court) {
        return `${time}__${court}`;
    }

    function getSlotData(state, time, court) {
        const key = getSlotKey(time, court);
        if (!state.slots[key]) {
            state.slots[key] = { teamA: '', teamB: '', scoreA: 0, scoreB: 0, status: 'pending' };
        }
        return state.slots[key];
    }

    function notify(msg, type = 'success') {
        if (typeof showToast === 'function') {
            showToast(msg, type, 2600);
        }
    }

    window.americanaAddEntry = function () {
        const nameEl = document.getElementById('am-entry-name');
        const noteEl = document.getElementById('am-entry-note');
        const name = (nameEl ? nameEl.value : '').trim();
        const note = (noteEl ? noteEl.value : '').trim();
        if (!name) {
            notify('Escribe el nombre del jugador o pareja', 'warning');
            return;
        }
        const state = loadAmericanaState();
        state.entries.push({
            id: 'am_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            name,
            note
        });
        saveAmericanaState(state);
        if (nameEl) nameEl.value = '';
        if (noteEl) noteEl.value = '';
        notify(`Añadido a la Americana: ${name}`);
        window.renderAdminAmericanaSection();
    };

    window.americanaRemoveEntry = function (id) {
        const state = loadAmericanaState();
        state.entries = state.entries.filter(e => e.id !== id);
        saveAmericanaState(state);
        window.renderAdminAmericanaSection();
    };

    window.americanaSelectRound = function (time) {
        activeRoundTime = time;
        window.renderAdminAmericanaSection();
    };

    window.americanaUpdateSlotField = function (time, court, field, value) {
        const state = loadAmericanaState();
        const slot = getSlotData(state, time, court);
        slot[field] = value;
        saveAmericanaState(state);
    };

    window.americanaStepScore = function (time, court, side, delta) {
        const state = loadAmericanaState();
        const slot = getSlotData(state, time, court);
        const key = side === 'A' ? 'scoreA' : 'scoreB';
        slot[key] = Math.max(0, (Number(slot[key]) || 0) + delta);
        saveAmericanaState(state);
        window.renderAdminAmericanaSection();
    };

    window.americanaCycleStatus = function (time, court) {
        const state = loadAmericanaState();
        const slot = getSlotData(state, time, court);
        const order = ['pending', 'live', 'finished'];
        const nextIdx = (order.indexOf(slot.status) + 1) % order.length;
        slot.status = order[nextIdx];
        saveAmericanaState(state);
        window.renderAdminAmericanaSection();
    };

    window.americanaClearSlot = function (time, court) {
        const state = loadAmericanaState();
        state.slots[getSlotKey(time, court)] = { teamA: '', teamB: '', scoreA: 0, scoreB: 0, status: 'pending' };
        saveAmericanaState(state);
        window.renderAdminAmericanaSection();
    };

    window.americanaAutoAssignRound = function (time) {
        const state = loadAmericanaState();
        if (state.entries.length < 2) {
            notify('Apunta al menos 2 parejas/jugadores para sortear la ronda', 'warning');
            return;
        }
        const round = AMERICANA_SCHEDULE.find(r => r.time === time);
        if (!round) return;

        // Barajar apuntados (Fisher-Yates)
        const pool = state.entries.map(e => e.name);
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        let assigned = 0;
        round.courts.forEach(court => {
            if (pool.length >= 2) {
                const teamA = pool.shift();
                const teamB = pool.shift();
                state.slots[getSlotKey(time, court)] = {
                    teamA,
                    teamB,
                    scoreA: 0,
                    scoreB: 0,
                    status: 'pending'
                };
                assigned++;
            }
        });

        saveAmericanaState(state);
        notify(`Ronda ${time} sorteada en ${assigned} pista(s)`);
        window.renderAdminAmericanaSection();
    };

    window.americanaResetAll = function () {
        if (!confirm('¿Vaciar todos los apuntados y partidos de la Americana de Consolación? (No afecta al torneo oficial)')) return;
        saveAmericanaState({ entries: [], slots: {} });
        notify('Americana reseteada', 'info');
        window.renderAdminAmericanaSection();
    };

    window.renderAdminAmericanaSection = function () {
        const container = document.getElementById('admin-americana-view');
        if (!container) return;

        const state = loadAmericanaState();
        const currentRound = AMERICANA_SCHEDULE.find(r => r.time === activeRoundTime) || AMERICANA_SCHEDULE[0];

        const totalActiveMatches = Object.values(state.slots).filter(s => s && (s.teamA || s.teamB)).length;

        const roundTabsHtml = AMERICANA_SCHEDULE.map(r => {
            const isAct = r.time === currentRound.time;
            return `
                <button type="button" onclick="americanaSelectRound('${r.time}')"
                    style="padding:0.55rem 0.95rem; border-radius:10px; border:1.5px solid ${isAct ? '#0284c7' : '#cbd5e1'}; background:${isAct ? 'linear-gradient(135deg,#06b6d4,#0284c7)' : '#ffffff'}; color:${isAct ? '#ffffff' : '#0f172a'}; font-weight:800; font-size:0.82rem; cursor:pointer; display:inline-flex; align-items:center; gap:0.4rem;">
                    <i class="fas fa-clock"></i> ${r.time}–${r.end}
                    <span style="background:${isAct ? 'rgba(255,255,255,0.22)' : '#e2e8f0'}; color:${isAct ? '#fff' : '#334155'}; border-radius:999px; padding:0.1rem 0.45rem; font-size:0.72rem;">${r.courts.length} pistas</span>
                </button>
            `;
        }).join('');

        const entriesHtml = state.entries.length === 0
            ? `<div style="padding:1rem; text-align:center; color:#64748b; font-size:0.85rem; background:#f8fafc; border-radius:10px; border:1px dashed #cbd5e1;">Todavía no hay jugadores/parejas apuntados. Añádelos arriba conforme vayan cayendo eliminados.</div>`
            : `<div style="display:flex; flex-wrap:wrap; gap:0.45rem;">
                ${state.entries.map((e, idx) => `
                    <div style="display:inline-flex; align-items:center; gap:0.45rem; background:#ecfeff; border:1px solid #a5f3fc; color:#0e7490; padding:0.35rem 0.65rem; border-radius:999px; font-size:0.82rem; font-weight:700;">
                        <span style="opacity:0.65; font-size:0.72rem;">#${idx + 1}</span>
                        <span>${esc(e.name)}</span>
                        ${e.note ? `<span style="font-size:0.72rem; background:#cffafe; padding:0.08rem 0.4rem; border-radius:999px;">${esc(e.note)}</span>` : ''}
                        <button type="button" onclick="americanaRemoveEntry('${e.id}')" title="Quitar" style="border:none; background:transparent; color:#ef4444; cursor:pointer; font-weight:900; padding:0 0.15rem;">✕</button>
                    </div>
                `).join('')}
               </div>`;

        const datalistOptions = state.entries.map(e => `<option value="${esc(e.name)}"></option>`).join('');

        const courtsHtml = currentRound.courts.map(court => {
            const slot = getSlotData(state, currentRound.time, court);
            const statusMap = {
                pending: { label: '⏳ Pendiente', bg: '#f1f5f9', color: '#475569' },
                live: { label: '🔴 En juego', bg: '#fee2e2', color: '#b91c1c' },
                finished: { label: '✔ Finalizado', bg: '#dcfce7', color: '#15803d' }
            };
            const st = statusMap[slot.status] || statusMap.pending;

            return `
                <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-top:4px solid #06b6d4; border-radius:14px; padding:0.95rem; box-shadow:0 4px 14px rgba(15,23,42,0.05); display:flex; flex-direction:column; gap:0.65rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                        <div style="font-weight:900; font-size:0.98rem; color:#0f172a; display:flex; align-items:center; gap:0.4rem;">
                            <span style="background:#06b6d4; color:#fff; border-radius:8px; padding:0.2rem 0.5rem; font-size:0.78rem;">${esc(court)}</span>
                            <span style="font-size:0.76rem; color:#64748b; font-weight:700;">${currentRound.time} – ${currentRound.end}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:0.35rem;">
                            <button type="button" onclick="americanaCycleStatus('${currentRound.time}','${esc(court)}')"
                                style="border:none; background:${st.bg}; color:${st.color}; font-weight:800; font-size:0.72rem; padding:0.25rem 0.55rem; border-radius:999px; cursor:pointer;">
                                ${st.label}
                            </button>
                            <button type="button" onclick="americanaClearSlot('${currentRound.time}','${esc(court)}')" title="Limpiar pista"
                                style="border:1px solid #e2e8f0; background:#fff; color:#64748b; border-radius:8px; padding:0.2rem 0.45rem; cursor:pointer; font-size:0.72rem;">
                                <i class="fas fa-eraser"></i>
                            </button>
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:0.45rem;">
                        <div style="display:flex; align-items:center; gap:0.45rem;">
                            <span style="background:#0284c7; color:#fff; font-weight:900; font-size:0.72rem; width:22px; height:22px; border-radius:6px; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">A</span>
                            <input type="text" list="am-entries-datalist" value="${esc(slot.teamA)}" placeholder="Pareja / Jugadores A..."
                                onchange="americanaUpdateSlotField('${currentRound.time}','${esc(court)}','teamA',this.value)"
                                style="flex:1; min-width:0; padding:0.45rem 0.6rem; border:1px solid #cbd5e1; border-radius:8px; font-size:0.84rem; font-weight:700; color:#0f172a;">
                            <div style="display:inline-flex; align-items:center; gap:0.25rem; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:0.15rem;">
                                <button type="button" onclick="americanaStepScore('${currentRound.time}','${esc(court)}','A',-1)" style="width:24px; height:24px; border:none; background:#e2e8f0; border-radius:6px; font-weight:900; cursor:pointer;">−</button>
                                <strong style="min-width:22px; text-align:center; font-size:0.9rem;">${slot.scoreA ?? 0}</strong>
                                <button type="button" onclick="americanaStepScore('${currentRound.time}','${esc(court)}','A',1)" style="width:24px; height:24px; border:none; background:#06b6d4; color:#fff; border-radius:6px; font-weight:900; cursor:pointer;">+</button>
                            </div>
                        </div>

                        <div style="display:flex; align-items:center; gap:0.45rem;">
                            <span style="background:#f59e0b; color:#fff; font-weight:900; font-size:0.72rem; width:22px; height:22px; border-radius:6px; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">B</span>
                            <input type="text" list="am-entries-datalist" value="${esc(slot.teamB)}" placeholder="Pareja / Jugadores B..."
                                onchange="americanaUpdateSlotField('${currentRound.time}','${esc(court)}','teamB',this.value)"
                                style="flex:1; min-width:0; padding:0.45rem 0.6rem; border:1px solid #cbd5e1; border-radius:8px; font-size:0.84rem; font-weight:700; color:#0f172a;">
                            <div style="display:inline-flex; align-items:center; gap:0.25rem; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:0.15rem;">
                                <button type="button" onclick="americanaStepScore('${currentRound.time}','${esc(court)}','B',-1)" style="width:24px; height:24px; border:none; background:#e2e8f0; border-radius:6px; font-weight:900; cursor:pointer;">−</button>
                                <strong style="min-width:22px; text-align:center; font-size:0.9rem;">${slot.scoreB ?? 0}</strong>
                                <button type="button" onclick="americanaStepScore('${currentRound.time}','${esc(court)}','B',1)" style="width:24px; height:24px; border:none; background:#f59e0b; color:#fff; border-radius:6px; font-weight:900; cursor:pointer;">+</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <datalist id="am-entries-datalist">${datalistOptions}</datalist>
            <div style="max-width: 1180px; margin: 1.1rem auto; padding: 0 1rem 2rem; font-family: 'Outfit', sans-serif;">
                <!-- Cabecera -->
                <div style="background: linear-gradient(135deg, #083344 0%, #0e7490 55%, #0284c7 100%); color: #ffffff; border-radius: 16px; padding: 1.35rem 1.55rem; margin-bottom: 1.2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: 0 8px 24px rgba(8,51,68,0.18);">
                    <div>
                        <div style="display:inline-flex; align-items:center; gap:0.4rem; background:#67e8f9; color:#083344; font-weight:900; font-size:0.74rem; padding:0.22rem 0.65rem; border-radius:999px; margin-bottom:0.45rem; letter-spacing:0.04em;">
                            🎾 CONTROL INDEPENDIENTE · NO AFECTA AL TORNEO OFICIAL
                        </div>
                        <h2 style="margin:0; font-size:1.45rem; font-weight:900; letter-spacing:-0.02em;">Americana de Consolación</h2>
                        <p style="margin:0.25rem 0 0; opacity:0.9; font-size:0.86rem;">Apunta aquí a los jugadores/parejas eliminados que quieran seguir jugando de 16:10 a 18:20 y repártelos por pista.</p>
                    </div>
                    <div style="display:flex; gap:0.65rem; align-items:center; flex-wrap:wrap;">
                        <div style="background:rgba(255,255,255,0.14); border-radius:12px; padding:0.55rem 0.9rem; text-align:center;">
                            <div style="font-size:1.25rem; font-weight:900; line-height:1;">${state.entries.length}</div>
                            <div style="font-size:0.7rem; opacity:0.85; font-weight:700;">Apuntados</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.14); border-radius:12px; padding:0.55rem 0.9rem; text-align:center;">
                            <div style="font-size:1.25rem; font-weight:900; line-height:1;">${totalActiveMatches}</div>
                            <div style="font-size:0.7rem; opacity:0.85; font-weight:700;">Pistas asignadas</div>
                        </div>
                        <button type="button" onclick="americanaResetAll()" style="border:1px solid rgba(255,255,255,0.35); background:rgba(239,68,68,0.22); color:#fff; border-radius:10px; padding:0.55rem 0.85rem; font-weight:800; font-size:0.78rem; cursor:pointer;">
                            <i class="fas fa-trash-alt"></i> Resetear
                        </button>
                    </div>
                </div>

                <!-- Alta rápida de apuntados -->
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1rem 1.15rem; margin-bottom:1.15rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
                    <div style="font-weight:900; font-size:0.95rem; color:#0f172a; margin-bottom:0.65rem; display:flex; align-items:center; gap:0.45rem;">
                        <i class="fas fa-user-plus" style="color:#0284c7;"></i> Apuntar jugador o pareja a la Americana
                    </div>
                    <div style="display:flex; gap:0.55rem; flex-wrap:wrap; margin-bottom:0.85rem;">
                        <input id="am-entry-name" type="text" placeholder="Ej: Carlos / Marta (o nombre del jugador)"
                            onkeydown="if(event.key==='Enter'){americanaAddEntry();}"
                            style="flex:2; min-width:220px; padding:0.55rem 0.75rem; border:1.5px solid #cbd5e1; border-radius:10px; font-size:0.88rem; font-weight:600;">
                        <input id="am-entry-note" type="text" placeholder="Nivel / Categoría (opcional, ej: 4ª Mixta)"
                            onkeydown="if(event.key==='Enter'){americanaAddEntry();}"
                            style="flex:1; min-width:170px; padding:0.55rem 0.75rem; border:1.5px solid #cbd5e1; border-radius:10px; font-size:0.88rem;">
                        <button type="button" onclick="americanaAddEntry()"
                            style="padding:0.55rem 1.1rem; border:none; border-radius:10px; background:linear-gradient(135deg,#06b6d4,#0284c7); color:#fff; font-weight:800; font-size:0.86rem; cursor:pointer;">
                            <i class="fas fa-plus"></i> Apuntar
                        </button>
                    </div>
                    ${entriesHtml}
                </div>

                <!-- Selector de franja horaria + sorteo rápido -->
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
                    <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                        ${roundTabsHtml}
                    </div>
                    <button type="button" onclick="americanaAutoAssignRound('${currentRound.time}')"
                        style="padding:0.55rem 1rem; border:none; border-radius:10px; background:#0f172a; color:#ccff00; font-weight:900; font-size:0.82rem; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem;">
                        <i class="fas fa-random"></i> Sortear esta ronda (${currentRound.time})
                    </button>
                </div>

                <!-- Parrilla de pistas de la ronda activa -->
                <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap:0.9rem;">
                    ${courtsHtml}
                </div>
            </div>
        `;
    };
})();
