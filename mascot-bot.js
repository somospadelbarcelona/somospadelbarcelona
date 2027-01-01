/**
 * SomosPadel BCN - Centro Inteligente del Jugador
 * Asistente IA Avanzado con preguntas infinitas, memoria conversacional,
 * análisis en vivo y Guía Rápida del Jugador conectada a window.tournamentData.
 */

class PadelBot {
    constructor() {
        this.isOpen = false;
        this.activeView = 'chat'; // 'chat' | 'guide' | 'nav'
        this.bubbleDismissed = false;
        this.bubbleTimer = null;
        this.context = {
            lastTeam: null,
            lastCategory: null,
            lastCourt: null
        };
        this.bubblePhrases = [
            "¡Tócame! Prometo no fallar el punto de oro 😅🎾",
            "Psst... aquí tienes TODO el torneo a 1 clic ⚡",
            "¿Un globo al cristal? Mejor clícame a mí 👀",
            "¿Quién se lleva la paletilla de jamón? 🍖 ¡Entra!",
            "¡No me dejes en visto! Púlsame y te digo tu pista 😂",
            "¿Te pierdes? ¡Soy tu GPS del torneo! 🧭🎾",
            "¡Tócame para saber tus opciones de playoff! 🔮",
            "¿Buscas tu pista o rival? ¡Te lo chivo al instante! 🏆",
            "¿Dudas con normas, horarios o cruces? ¡Pregúntame! 💬"
        ];
        this.bubbleIdx = 0;

        this.infiniteQuestionPool = [
            "🏆 Mi próximo partido",
            "🔥 En juego ahora",
            "📊 Mi clasificación",
            "🔮 ¿Paso a eliminatorias?",
            "🔍 Analizar a mi rival",
            "📅 Próximo turno",
            "⚡ Normas rápidas",
            "👑 Líderes del torneo",
            "📈 Estadísticas en vivo",
            "🏟️ Estado de pistas",
            "🏆 Horario eliminatorias",
            "🍖 Premios y Jamón",
            "⏱️ ¿Qué pasa si acaba el tiempo?",
            "⚖️ ¿Cómo funcionan los desempates?",
            "🎾 ¿Dónde aviso del resultado?",
            "📋 Ver categorías"
        ];
        this.poolOffset = 0;
        this.currentSuggestions = this.infiniteQuestionPool.slice(0, 6);

        this.init();
    }

    init() {
        this.createUI();
        this.addEventListeners();
        this.welcomeMessage();
        this.initInteractiveBubble();
    }

    buildDynamicBubblePhrase() {
        const data = window.tournamentData || {};
        const matches = Array.isArray(data.matches) ? data.matches : [];
        const fav = localStorage.getItem('somospadel_my_team');
        const liveCount = matches.filter(m => m.status === 'live').length;

        const dynamicPool = [];
        if (fav) {
            const firstName = fav.split(/[\/&]/)[0].trim().split(' ')[0];
            const nextM = matches.find(m => (m.teamA === fav || m.teamB === fav) && (m.status === 'live' || m.status === 'pending'));
            if (nextM && nextM.status === 'live') {
                dynamicPool.push(`🔥 ¡${firstName}, estás EN JUEGO en ${nextM.court}! Clícame`);
            } else if (nextM) {
                dynamicPool.push(`🎾 ¡${firstName}! Tu próximo partido es a las ${nextM.time} · Tócame`);
            } else {
                dynamicPool.push(`🏆 ¡${firstName}! Mira cómo vas en tu grupo aquí 👇`);
            }
        }
        if (liveCount > 0) {
            dynamicPool.push(`🔴 ¡${liveCount} ${liveCount === 1 ? 'partido' : 'partidos'} EN JUEGO ahora! Púlsame`);
        }

        const allPhrases = [...dynamicPool, ...this.bubblePhrases];
        const phrase = allPhrases[this.bubbleIdx % allPhrases.length];
        this.bubbleIdx++;
        return phrase;
    }

    initInteractiveBubble() {
        const bubble = document.getElementById('padel-ball-bubble');
        const textEl = document.getElementById('padel-ball-bubble-text');
        const btn = document.getElementById('header-padel-hub-btn');
        if (!bubble || !textEl) return;

        bubble.addEventListener('click', () => this.onBallClick());

        const showNextBubble = () => {
            if (this.isOpen || this.bubbleDismissed) return;
            textEl.textContent = this.buildDynamicBubblePhrase();
            bubble.classList.add('show');
            if (btn) {
                btn.classList.add('is-wiggling');
                setTimeout(() => btn.classList.remove('is-wiggling'), 950);
            }
            setTimeout(() => {
                if (!this.isOpen) bubble.classList.remove('show');
            }, 6200);
        };

        setTimeout(showNextBubble, 1400);
        this.bubbleTimer = setInterval(showNextBubble, 14000);
    }

    dismissBubble() {
        this.bubbleDismissed = true;
        const bubble = document.getElementById('padel-ball-bubble');
        if (bubble) bubble.classList.remove('show');
    }

    onBallClick() {
        const bubble = document.getElementById('padel-ball-bubble');
        const btn = document.getElementById('header-padel-hub-btn');
        if (bubble) bubble.classList.remove('show');
        if (btn) {
            btn.classList.add('is-boing');
            setTimeout(() => btn.classList.remove('is-boing'), 420);
        }
        this.toggleWindow();
    }

    renderLiveHubSummary() {
        const box = document.getElementById('bot-live-summary');
        if (!box) return;
        const data = window.tournamentData || {};
        const matches = Array.isArray(data.matches) ? data.matches : [];
        const liveCount = matches.filter(m => m.status === 'live').length;
        const finishedCount = matches.filter(m => m.status === 'finished').length;
        const pendingAll = matches
            .filter(m => m.status === 'pending' && m.time && m.time !== 'TBD')
            .sort((a, b) => a.time.localeCompare(b.time));
        const nextTurn = pendingAll.length ? pendingAll[0].time : null;
        const fav = localStorage.getItem('somospadel_my_team');

        if (fav) {
            const myMatches = matches
                .filter(m => m.teamA === fav || m.teamB === fav)
                .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
            const nextM = myMatches.find(m => m.status === 'live') || myMatches.find(m => m.status === 'pending');
            const sample = myMatches[0];
            let posText = '';
            if (sample && typeof window.getStandings === 'function' && sample.group) {
                const st = window.getStandings(sample.category, sample.group);
                const idx = st.findIndex(t => t.name === fav);
                if (idx !== -1) {
                    const me = st[idx];
                    posText = `<strong>${idx + 1}º</strong> · ${me.points} pts · ${me.won}G/${me.played}J · ${me.diff >= 0 ? '+' + me.diff : me.diff} dif`;
                }
            }
            const nextLine = nextM
                ? (nextM.status === 'live'
                    ? `<span class="bls-live">🔴 EN JUEGO ahora en ${this.escape(nextM.court)}</span>`
                    : `<span>⏰ Próximo: <strong>${this.escape(nextM.time)}</strong> · ${this.escape(nextM.court)} vs ${this.escape(nextM.teamA === fav ? nextM.teamB : nextM.teamA)}</span>`)
                : `<span>✅ Has completado tus partidos programados</span>`;

            box.innerHTML = `
                <div class="bls-card bls-my-card">
                    <div class="bls-top">
                        <span class="bls-pill"><i class="fas fa-star"></i> TU PAREJA</span>
                        <span class="bls-meta">${posText || `${finishedCount}/${matches.length} jugados`}</span>
                    </div>
                    <div class="bls-team">${this.escape(fav)}</div>
                    <div class="bls-next">${nextLine}</div>
                </div>
            `;
        } else {
            box.innerHTML = `
                <div class="bls-card bls-tourney-card">
                    <div class="bls-top">
                        <span class="bls-pill"><i class="fas fa-bolt"></i> TORNEO EN DIRECTO</span>
                        <span class="bls-meta">${liveCount > 0 ? `🔴 ${liveCount} en juego` : (nextTurn ? `⏰ Próx. turno ${this.escape(nextTurn)}` : 'En marcha')}</span>
                    </div>
                    <div class="bls-stats-row">
                        <span><strong>${finishedCount}</strong> jugados</span>
                        <span><strong>${liveCount}</strong> en pista</span>
                        <span><strong>${Math.max(0, matches.length - finishedCount - liveCount)}</strong> pendientes</span>
                    </div>
                    <button type="button" class="bls-pick-btn" onclick="window.switchDashboardTab && window.switchDashboardTab('hub'); window.padelBot && window.padelBot.closeWindow();">
                        <i class="fas fa-user-check"></i> Elegir mi pareja para seguimiento en vivo
                    </button>
                </div>
            `;
        }
    }

    escape(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    createUI() {
        const botHTML = `
            <div id="padel-bot-backdrop" class="padel-bot-backdrop"></div>

            <div id="padel-bot-window" role="dialog" aria-label="Centro rápido y asistente SomosPadel">
                <div class="bot-header">
                    <img src="logo-somospadel-bcn.png" class="bot-avatar-mini" alt="Avatar">
                    <div class="bot-info">
                        <h3>Centro SomosPadel BCN</h3>
                        <span><div class="online-dot"></div> Guía rápida y asistente IA en vivo</span>
                    </div>
                    <button type="button" id="bot-clear-btn" class="bot-icon-btn" title="Reiniciar conversación" aria-label="Reiniciar conversación">
                        <i class="fas fa-rotate-right"></i>
                    </button>
                    <button type="button" id="bot-close-btn" class="bot-close-btn" aria-label="Cerrar asistente">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div id="bot-live-summary" class="bot-live-summary"></div>

                <div class="bot-mode-tabs" role="tablist" aria-label="Secciones del asistente">
                    <button type="button" class="bmt-btn active" data-bot-view="chat" role="tab" aria-selected="true">
                        <i class="fas fa-comments"></i> Asistente IA
                    </button>
                    <button type="button" class="bmt-btn" data-bot-view="guide" role="tab" aria-selected="false">
                        <i class="fas fa-compass"></i> Guía Rápida
                    </button>
                    <button type="button" class="bmt-btn" data-bot-view="nav" role="tab" aria-selected="false">
                        <i class="fas fa-bolt"></i> Accesos
                    </button>
                </div>

                <!-- VISTA 1: ASISTENTE IA -->
                <div id="bot-view-chat" class="bot-view active">
                    <div id="bot-messages" class="bot-messages"></div>
                    <div class="bot-suggestions" id="bot-suggestions"></div>
                    <div class="bot-input-area">
                        <input type="text" id="bot-input" placeholder="Pregunta cualquier cosa: jugador, pista, hora, norma..." autocomplete="off">
                        <button id="bot-send" class="bot-send-btn" aria-label="Enviar">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>

                <!-- VISTA 2: GUÍA RÁPIDA DEL JUGADOR -->
                <div id="bot-view-guide" class="bot-view">
                    <div class="bot-guide-scroll">
                        <div class="bgs-intro">
                            <strong><i class="fas fa-map-signs"></i> Guía Rápida del Jugador</strong>
                            <span>Todo lo que necesitas saber hoy en 30 segundos. Pulsa cualquier tarjeta para preguntar más a la IA.</span>
                        </div>

                        <div class="bgs-card">
                            <div class="bgs-card-hdr"><span class="bgs-ico">✅</span> <strong>Antes de entrar a pista</strong></div>
                            <ul>
                                <li>Revisa tu <strong>pista y hora</strong> 10 minutos antes del turno.</li>
                                <li>El calentamiento es de <strong>3 minutos</strong> para no retrasar el cuadro.</li>
                                <li>Si no encuentras a tus rivales, avisa en <strong>Carpa Central</strong>.</li>
                            </ul>
                            <button type="button" class="bgs-ask-btn" data-bot-query="Mi próximo partido">Ver mi próximo partido →</button>
                        </div>

                        <div class="bgs-card">
                            <div class="bgs-card-hdr"><span class="bgs-ico">⚡</span> <strong>Reglas clave en partido</strong></div>
                            <ul>
                                <li><strong>Punto de oro</strong> en todos los 40-40 (decide quien resta).</li>
                                <li><strong>Bola dudosa</strong> = se repite el punto (fair play siempre).</li>
                                <li><strong>Fin de tiempo</strong>: el juego en curso NO suma, salvo si hay <strong>empate a juegos</strong> (ej. 2-2), donde sí se termina para desempatar.</li>
                            </ul>
                            <button type="button" class="bgs-ask-btn" data-bot-query="Normas rápidas">Consultar normativa completa →</button>
                        </div>

                        <div class="bgs-card">
                            <div class="bgs-card-hdr"><span class="bgs-ico">📢</span> <strong>Al terminar el partido</strong></div>
                            <ul>
                                <li>La pareja <strong>ganadora</strong> debe comunicar el resultado en <strong>Carpa Central</strong> inmediatamente.</li>
                                <li>Tu clasificación y diferencia de juegos se actualizan al instante en la app y en el Modo TV.</li>
                            </ul>
                            <button type="button" class="bgs-ask-btn" data-bot-query="Mi clasificación">Ver mi clasificación actual →</button>
                        </div>

                        <div class="bgs-card">
                            <div class="bgs-card-hdr"><span class="bgs-ico">🏆</span> <strong>Clasificación y Eliminatorias</strong></div>
                            <ul>
                                <li><strong>Desempates</strong>: Puntos → Diferencia de juegos → Enfrentamiento directo → Sorteo.</li>
                                <li>Clasifican los mejores de cada grupo (Top 2 por grupo, o Top 4 si es grupo único).</li>
                            </ul>
                            <button type="button" class="bgs-ask-btn" data-bot-query="¿Paso a eliminatorias?">Calcular mis opciones de playoff →</button>
                        </div>

                        <div class="bgs-card">
                            <div class="bgs-card-hdr"><span class="bgs-ico">🍖</span> <strong>Premios y Sorteo Final</strong></div>
                            <ul>
                                <li><strong>Campeones</strong>: Paletilla de Jamón (x2).</li>
                                <li><strong>Subcampeones</strong>: Bolsa con productos cosméticos de Laboratorios Lensa + protectores de pala SevenKarbon.</li>
                                <li><strong>Americana Consolación</strong>: Bolsa con productos cosméticos de Laboratorios Lensa + camiseta Almezheir.</li>
                                <li><strong>Sorteo Final</strong> para todos los asistentes (Paletilla, ropa, bravas y mucho más).</li>
                            </ul>
                            <button type="button" class="bgs-ask-btn" data-bot-query="Premios y Jamón">Ver lista completa de premios →</button>
                        </div>
                    </div>
                </div>

                <!-- VISTA 3: ACCESOS DIRECTOS -->
                <div id="bot-view-nav" class="bot-view">
                    <div class="bot-quick-nav" aria-label="Accesos rápidos del torneo">
                        <div class="bqn-title"><i class="fas fa-bolt"></i> NAVEGACIÓN INSTANTÁNEA</div>
                        <div class="bqn-grid">
                            <button type="button" class="bqn-item bqn-hub" data-bot-tab="hub"><i class="fas fa-th-large"></i><span>Inicio</span></button>
                            <button type="button" class="bqn-item bqn-standings" data-bot-tab="standings"><i class="fas fa-list-ol"></i><span>Clasificación</span></button>
                            <button type="button" class="bqn-item bqn-matches" data-bot-tab="matches"><i class="fas fa-table-tennis"></i><span>Partidos</span></button>
                            <button type="button" class="bqn-item bqn-schedule" data-bot-tab="schedule"><i class="fas fa-calendar-alt"></i><span>Programación</span></button>
                            <button type="button" class="bqn-item bqn-playoffs" data-bot-tab="playoffs"><i class="fas fa-trophy"></i><span>Eliminatorias</span></button>
                            <button type="button" class="bqn-item bqn-stats" data-bot-tab="stats"><i class="fas fa-chart-bar"></i><span>Estadísticas</span></button>
                            <button type="button" class="bqn-item bqn-rules" data-bot-tab="rules"><i class="fas fa-book-open"></i><span>Normativa</span></button>
                            <button type="button" class="bqn-item bqn-live" data-bot-action="live"><i class="fas fa-broadcast-tower"></i><span>En Juego</span></button>
                            <a href="tv.html" target="_blank" class="bqn-item bqn-tv"><i class="fas fa-tv"></i><span>Modo TV</span></a>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', botHTML);
        this.renderSuggestions();
    }

    switchView(view) {
        this.activeView = view;
        document.querySelectorAll('.bmt-btn').forEach(btn => {
            const isTarget = btn.getAttribute('data-bot-view') === view;
            btn.classList.toggle('active', isTarget);
            btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
        });
        document.querySelectorAll('.bot-view').forEach(v => v.classList.remove('active'));
        const targetEl = document.getElementById(`bot-view-${view}`);
        if (targetEl) targetEl.classList.add('active');
    }

    addEventListeners() {
        const closeBtn = document.getElementById('bot-close-btn');
        const clearBtn = document.getElementById('bot-clear-btn');
        const backdrop = document.getElementById('padel-bot-backdrop');
        const win = document.getElementById('padel-bot-window');

        if (closeBtn) closeBtn.addEventListener('click', () => this.closeWindow());
        if (backdrop) backdrop.addEventListener('click', () => this.closeWindow());
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                const container = document.getElementById('bot-messages');
                if (container) container.innerHTML = '';
                this.context = { lastTeam: null, lastCategory: null, lastCourt: null };
                this.switchView('chat');
                this.renderSuggestions(this.infiniteQuestionPool.slice(0, 6));
                this.welcomeMessage(true);
            });
        }

        document.querySelectorAll('.bmt-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchView(btn.getAttribute('data-bot-view'));
            });
        });

        // Delegación global dentro de la ventana del bot
        if (win) {
            win.addEventListener('click', (e) => {
                const tabBtn = e.target.closest('[data-bot-tab]');
                if (tabBtn) {
                    const tab = tabBtn.getAttribute('data-bot-tab');
                    if (typeof window.switchDashboardTab === 'function') {
                        window.switchDashboardTab(tab);
                    }
                    this.closeWindow();
                    return;
                }

                const liveBtn = e.target.closest('[data-bot-action="live"]');
                if (liveBtn) {
                    if (typeof window.switchDashboardTab === 'function') {
                        window.switchDashboardTab('schedule');
                    }
                    this.closeWindow();
                    return;
                }

                const queryBtn = e.target.closest('[data-bot-query]');
                if (queryBtn) {
                    const q = queryBtn.getAttribute('data-bot-query');
                    this.switchView('chat');
                    this.handleUserInput(q);
                    return;
                }
            });
        }

        document.getElementById('bot-send').addEventListener('click', () => this.handleUserInput());
        document.getElementById('bot-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUserInput();
        });

        document.getElementById('bot-suggestions').addEventListener('click', (e) => {
            const tag = e.target.closest('.suggestion-tag');
            if (!tag) return;
            if (tag.dataset.more === '1') {
                this.cycleSuggestions();
                return;
            }
            this.handleUserInput(tag.innerText);
        });
    }

    cycleSuggestions() {
        this.poolOffset = (this.poolOffset + 5) % this.infiniteQuestionPool.length;
        const nextBatch = [];
        for (let i = 0; i < 5; i++) {
            nextBatch.push(this.infiniteQuestionPool[(this.poolOffset + i) % this.infiniteQuestionPool.length]);
        }
        this.renderSuggestions(nextBatch);
    }

    closeWindow() {
        this.isOpen = false;
        const win = document.getElementById('padel-bot-window');
        const backdrop = document.getElementById('padel-bot-backdrop');
        const hdrBtn = document.getElementById('header-padel-hub-btn');
        if (win) win.classList.remove('open');
        if (backdrop) backdrop.classList.remove('open');
        if (hdrBtn) hdrBtn.classList.remove('active');
    }

    toggleWindow() {
        this.isOpen = !this.isOpen;
        const win = document.getElementById('padel-bot-window');
        const backdrop = document.getElementById('padel-bot-backdrop');
        const hdrBtn = document.getElementById('header-padel-hub-btn');
        if (this.isOpen) this.renderLiveHubSummary();
        if (win) win.classList.toggle('open', this.isOpen);
        if (backdrop) backdrop.classList.toggle('open', this.isOpen);
        if (hdrBtn) hdrBtn.classList.toggle('active', this.isOpen);
    }

    welcomeMessage(immediate = false) {
        const send = () => {
            this.addMessage(
                "bot",
                "¡Hola! 👋 Soy tu **Asistente IA y Guía Rápida** de **SomosPadel Barcelona**.\n\nPuedes preguntarme **cualquier cosa** en tiempo real:\n• Un **jugador o pareja** (ej. *\"¿Cuándo juega Oscar?\"*)\n• Una **pista u hora** (ej. *\"Pista 2\"*, *\"16:30\"*)\n• Tus **opciones de playoff**, **rivales**, **líderes** o **normativa**.\n\n¡Escribe libremente o toca las sugerencias de abajo! 👇"
            );
        };
        if (immediate) send();
        else setTimeout(send, 600);
    }

    addMessage(sender, text, isRawHtml = false) {
        const container = document.getElementById('bot-messages');
        if (!container) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = `msg msg-${sender}`;
        if (isRawHtml) {
            msgDiv.innerHTML = text;
        } else {
            const safe = this.escape(text);
            msgDiv.innerHTML = safe
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/\n/g, '<br>');
        }
        container.appendChild(msgDiv);
        container.scrollTop = container.scrollHeight;
    }

    renderSuggestions(list = null) {
        const container = document.getElementById('bot-suggestions');
        if (!container) return;
        const items = Array.isArray(list) && list.length ? list.slice(0, 5) : this.currentSuggestions.slice(0, 5);
        this.currentSuggestions = items;
        container.innerHTML =
            items.map(s => `<button type="button" class="suggestion-tag">${this.escape(s)}</button>`).join('') +
            `<button type="button" class="suggestion-tag suggestion-more" data-more="1" title="Ver más preguntas">🎲 Más preguntas</button>`;
    }

    normalize(text) {
        return text ? text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim() : "";
    }

    async handleUserInput(textOverride = null) {
        try {
            const input = document.getElementById('bot-input');
            const val = (textOverride !== null ? textOverride : input.value).trim();
            if (!val) return;
            if (textOverride === null) input.value = '';
            this.switchView('chat');
            this.addMessage("user", val);

            const result = await this.processAI(val).catch(err => {
                console.error("AI Error:", err);
                return { text: "Ups, he tenido un pequeño cruce de cables... 😵 ¿Me lo puedes preguntar de otra forma?", html: false };
            });

            setTimeout(() => {
                if (typeof result === 'string') {
                    this.addMessage("bot", result, false);
                } else {
                    this.addMessage("bot", result.text, Boolean(result.html));
                    if (Array.isArray(result.followUps) && result.followUps.length) {
                        this.renderSuggestions(result.followUps);
                    }
                }
            }, 220);
        } catch (e) {
            console.error("Chatbot Error:", e);
        }
    }

    getAllTeams(matches) {
        const map = new Map();
        matches.forEach(m => {
            if (m.teamA && !m.teamA.includes('TBD') && !m.teamA.startsWith('Ganador')) {
                if (!map.has(m.teamA)) map.set(m.teamA, { name: m.teamA, cat: m.category, grp: m.group });
            }
            if (m.teamB && !m.teamB.includes('TBD') && !m.teamB.startsWith('Ganador')) {
                if (!map.has(m.teamB)) map.set(m.teamB, { name: m.teamB, cat: m.category, grp: m.group });
            }
        });
        return Array.from(map.values());
    }

    findMatchingTeams(keywords, matches) {
        if (!keywords.length) return [];
        const all = this.getAllTeams(matches);
        return all.filter(t => {
            const norm = this.normalize(t.name);
            return keywords.every(kw => norm.includes(kw));
        });
    }

    getTargetTeam(cleanName, keywords, matches) {
        if (keywords.length > 0) {
            const found = this.findMatchingTeams(keywords, matches);
            if (found.length === 1) {
                this.context.lastTeam = found[0].name;
                return { team: found[0], multiple: [] };
            }
            if (found.length > 1) {
                return { team: null, multiple: found };
            }
        }
        const fav = localStorage.getItem('somospadel_my_team');
        const fallbackName = fav || this.context.lastTeam;
        if (fallbackName) {
            const all = this.getAllTeams(matches);
            const exact = all.find(t => t.name === fallbackName);
            if (exact) return { team: exact, multiple: [] };
        }
        return { team: null, multiple: [] };
    }

    buildDisambiguationCard(cleanName, teams, intentPrefix = '') {
        const buttons = teams.slice(0, 6).map(t => {
            const query = intentPrefix ? `${intentPrefix} ${t.name}` : t.name;
            return `<button type="button" class="bot-chip-action" data-bot-query="${this.escape(query)}">🎾 ${this.escape(t.name)} <small>(${this.escape(t.cat || '')})</small></button>`;
        }).join('');
        return {
            html: true,
            text: `<div>🤔 He encontrado varias parejas para <strong>"${this.escape(cleanName)}"</strong>. Toca la que buscas:</div><div class="bot-chip-list">${buttons}</div>`
        };
    }

    async processAI(query) {
        const q = this.normalize(query);
        const data = window.tournamentData || {};
        const matches = Array.isArray(data.matches) ? data.matches : [];
        const categories = Array.isArray(data.categories) ? data.categories : [...new Set(matches.map(m => m.category).filter(Boolean))];

        const fillerWords = new Set([
            "proximo", "proxima", "partido", "partidos", "cuando", "juego", "juega", "juegan", "mi", "mis",
            "horario", "horarios", "pista", "pistas", "donde", "clasificacion", "puntos", "puesto", "posicion",
            "de", "la", "el", "los", "las", "un", "una", "a", "en", "para", "por", "con", "buscar", "jugador",
            "pareja", "hola", "me", "llamo", "soy", "ver", "dime", "total", "como", "va", "van", "voy", "que",
            "necesito", "pasar", "paso", "eliminatorias", "playoff", "rival", "rivales", "analizar", "su", "sus",
            "quien", "es", "son", "esta", "estan", "ahora", "del", "al", "torneo", "sobre", "cuanto", "cuantos"
        ]);

        const keywords = q
            .replace(/[¿?¡!.,:;()]/g, ' ')
            .split(/\s+/)
            .filter(w => w.length >= 3 && !fillerWords.has(w) && !/^\d+$/.test(w));
        const cleanName = keywords.join(" ").trim();

        // 1. SALUDOS / AYUDA
        if (/^(hola|buenas|buenos dias|buenas tardes|hey|ey|ayuda|help|menu)$/.test(q)) {
            return {
                text: "¡Hola! 👋 Pregúntame lo que quieras del torneo: **tu próximo partido**, **clasificación**, **opciones de playoff**, **análisis de rival**, **estado de una pista** (ej. *Pista 3*), **un horario** (ej. *16:30*) o cualquier **duda de normativa**.",
                followUps: ["🏆 Mi próximo partido", "🔥 En juego ahora", "📊 Mi clasificación", "🔮 ¿Paso a eliminatorias?", "👑 Líderes del torneo"]
            };
        }

        // 2. BÚSQUEDA POR PISTA ESPECÍFICA (ej. "pista 1", "en la pista 4")
        const courtMatch = q.match(/pista\s*(\d+)/);
        if (courtMatch) {
            const num = courtMatch[1];
            const courtMatches = matches.filter(m => this.normalize(m.court).includes(`pista ${num}`) || this.normalize(m.court) === `p${num}`);
            if (!courtMatches.length) {
                return { text: `No encuentro partidos registrados en la **Pista ${num}** ahora mismo.` };
            }
            const live = courtMatches.find(m => m.status === 'live');
            const upcoming = courtMatches.filter(m => m.status === 'pending').sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
            const finished = courtMatches.filter(m => m.status === 'finished');

            let out = `🏟️ **ESTADO DE PISTA ${num}:**\n\n`;
            if (live) {
                out += `🔴 **EN JUEGO AHORA** (${live.category}):\n${live.teamA} **${live.scoreA ?? 0}-${live.scoreB ?? 0}** ${live.teamB}\n\n`;
            } else {
                out += `⚪ Sin partido en juego en este instante.\n\n`;
            }
            if (upcoming.length) {
                out += `⏰ **Próximos en Pista ${num}:**\n`;
                upcoming.slice(0, 3).forEach(m => {
                    out += `• **${m.time}** (${m.category}): ${m.teamA} vs ${m.teamB}\n`;
                });
                out += `\n`;
            }
            if (finished.length) {
                const last = finished[finished.length - 1];
                out += `✅ **Último resultado:** ${last.teamA} **${last.scoreA}-${last.scoreB}** ${last.teamB}`;
            }
            return {
                text: out,
                followUps: ["🔥 En juego ahora", "📅 Próximo turno", "🏟️ Estado de pistas", "🏆 Mi próximo partido"]
            };
        }

        // 3. ESTADO GENERAL DE TODAS LAS PISTAS
        if (q.includes("estado de pistas") || q.includes("pistas libres") || q === "pistas") {
            const courts = [...new Set(matches.map(m => m.court).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
            if (!courts.length) return { text: "No hay pistas configuradas todavía." };
            let out = `🏟️ **RESUMEN DE PISTAS (${courts.length}):**\n\n`;
            courts.forEach(c => {
                const live = matches.find(m => m.court === c && m.status === 'live');
                const next = matches.filter(m => m.court === c && m.status === 'pending').sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'))[0];
                if (live) {
                    out += `🔴 **${c}**: ${live.teamA} (${live.scoreA ?? 0}-${live.scoreB ?? 0}) ${live.teamB}\n`;
                } else if (next) {
                    out += `⏰ **${c}**: Próx. ${next.time} (${next.category})\n`;
                } else {
                    out += `✅ **${c}**: Completada\n`;
                }
            });
            return {
                text: out,
                followUps: ["🔥 En juego ahora", "📅 Próximo turno", "🏆 Mi próximo partido", "📈 Estadísticas en vivo"]
            };
        }

        // 4. BÚSQUEDA POR HORA ESPECÍFICA (ej. "16:30", "a las 17:00")
        const timeMatch = q.match(/\b(\d{1,2}:\d{2})\b/);
        if (timeMatch) {
            const targetTime = timeMatch[1].padStart(5, '0');
            const atTime = matches.filter(m => m.time === targetTime);
            if (!atTime.length) {
                return { text: `No hay partidos programados exactamente a las **${targetTime}**. Pregúntame por **"Próximo turno"** para ver el siguiente bloque horario.` };
            }
            let out = `🕒 **PARTIDOS DE LAS ${targetTime} (${atTime.length}):**\n\n`;
            atTime.forEach(m => {
                const st = m.status === 'live' ? '🔴' : (m.status === 'finished' ? `✅ (${m.scoreA}-${m.scoreB})` : '⏰');
                out += `${st} **${m.court}** (${m.category}): ${m.teamA} vs ${m.teamB}\n`;
            });
            return {
                text: out,
                followUps: ["🔥 En juego ahora", "📅 Próximo turno", "🏆 Horario eliminatorias", "🏆 Mi próximo partido"]
            };
        }

        // 5. EN JUEGO AHORA
        if (q.includes("en juego") || q.includes("directo") || q.includes("marcador") || q === "ahora") {
            const live = matches.filter(m => m.status === 'live');
            if (!live.length) {
                const nextP = matches.filter(m => m.status === 'pending' && m.time && m.time !== 'TBD').sort((a, b) => a.time.localeCompare(b.time));
                if (nextP.length) {
                    return {
                        text: `⏸️ Ahora mismo no hay partidos en juego.\n\n⏰ El próximo turno empieza a las **${nextP[0].time}** (${nextP.filter(m => m.time === nextP[0].time).length} pistas).`,
                        followUps: ["📅 Próximo turno", "🏆 Mi próximo partido", "📊 Mi clasificación", "👑 Líderes del torneo"]
                    };
                }
                return { text: "⏸️ No hay partidos en juego en este momento." };
            }
            let out = `🔴 **${live.length} ${live.length === 1 ? 'PARTIDO' : 'PARTIDOS'} EN JUEGO AHORA:**\n\n`;
            live.slice(0, 8).forEach(m => {
                out += `• **${m.court}** (${m.category}): ${m.teamA} **${m.scoreA ?? 0}-${m.scoreB ?? 0}** ${m.teamB}\n`;
            });
            return {
                text: out,
                followUps: ["🏟️ Estado de pistas", "📅 Próximo turno", "🏆 Mi próximo partido", "📈 Estadísticas en vivo"]
            };
        }

        // 6. PRÓXIMO TURNO GENERAL
        if (q.includes("proximo turno") || q.includes("siguiente turno") || q.includes("que toca")) {
            const nextP = matches.filter(m => m.status === 'pending' && m.time && m.time !== 'TBD').sort((a, b) => a.time.localeCompare(b.time));
            if (!nextP.length) return { text: "✅ ¡Ya no quedan turnos pendientes en la programación!" };
            const t = nextP[0].time;
            const list = nextP.filter(m => m.time === t);
            let out = `⏰ **PRÓXIMO TURNO (${t}h · ${list.length} pistas):**\n\n`;
            list.slice(0, 8).forEach(m => {
                out += `• **${m.court}** (${m.category}): ${m.teamA} vs ${m.teamB}\n`;
            });
            return {
                text: out,
                followUps: ["🔥 En juego ahora", "🏆 Mi próximo partido", "🏆 Horario eliminatorias", "🏟️ Estado de pistas"]
            };
        }

        // 7. ANÁLISIS DE RIVAL
        if (q.includes("rival") || q.includes("contra quien")) {
            const { team, multiple } = this.getTargetTeam(cleanName, keywords, matches);
            if (multiple.length > 1) return this.buildDisambiguationCard(cleanName, multiple, 'rival');
            if (!team) {
                return { text: "🔍 Para analizar a tu rival necesito saber quién eres. **Escribe tu nombre** o elige tu pareja en **Inicio**." };
            }
            const nextM = matches
                .filter(m => (m.teamA === team.name || m.teamB === team.name) && (m.status === 'live' || m.status === 'pending'))
                .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'))[0];

            if (!nextM) {
                return { text: `✅ **${team.name}** no tiene rivales pendientes ahora mismo.` };
            }
            const rivalName = nextM.teamA === team.name ? nextM.teamB : nextM.teamA;
            let statsLine = 'Sin partidos finalizados todavía.';
            if (typeof window.getStandings === 'function' && nextM.group) {
                const st = window.getStandings(nextM.category, nextM.group);
                const rIdx = st.findIndex(x => x.name === rivalName);
                if (rIdx !== -1) {
                    const r = st[rIdx];
                    statsLine = `**${rIdx + 1}º** en Grupo ${nextM.group} · **${r.points} pts** · ${r.won}G/${r.played}J · Dif: **${r.diff >= 0 ? '+' + r.diff : r.diff}**`;
                }
            }
            return {
                text: `🔍 **SCOUTING DE TU PRÓXIMO RIVAL:**\n\n🎾 **${rivalName}**\n📍 ${nextM.court} · ⏰ ${nextM.status === 'live' ? '🔴 EN JUEGO' : nextM.time}\n📊 Situación: ${statsLine}\n\n💡 *Consejo: llega 5 minutos antes y calienta bien el globo y la volea.*`,
                followUps: ["🔮 ¿Paso a eliminatorias?", "📊 Mi clasificación", "⚡ Normas rápidas", "🏆 Mi próximo partido"]
            };
        }

        // 8. OPCIONES DE PLAYOFF / ¿QUÉ NECESITO PARA PASAR?
        if (q.includes("paso") || q.includes("playoff") || q.includes("necesito") || q.includes("opciones") || q.includes("clasifico")) {
            const { team, multiple } = this.getTargetTeam(cleanName, keywords, matches);
            if (multiple.length > 1) return this.buildDisambiguationCard(cleanName, multiple, 'opciones');
            if (!team || typeof window.getStandings !== 'function') {
                return { text: "🔮 Para calcular tus opciones de playoff necesito saber tu pareja. **Escribe tu nombre** o selecciónala en **Inicio**." };
            }
            const st = window.getStandings(team.cat, team.grp);
            const pos = st.findIndex(x => x.name === team.name);
            if (pos === -1) return { text: `No encuentro datos de clasificación de grupo para **${team.name}**.` };

            const me = st[pos];
            const catGrps = new Set(matches.filter(m => m.category === team.cat && (!m.stage || m.stage === 'group')).map(m => m.group)).size;
            const qualSlots = catGrps === 1 ? 4 : 2;
            const remaining = matches.filter(m => (m.teamA === team.name || m.teamB === team.name) && (!m.stage || m.stage === 'group') && m.status !== 'finished').length;
            const inZone = (pos + 1) <= qualSlots;

            let advice = '';
            if (inZone) {
                const cutTeam = st[qualSlots];
                const margin = cutTeam ? (me.points - cutTeam.points) : 0;
                advice = remaining === 0
                    ? `✅ **¡Fase de grupos terminada en zona de clasificación (${pos + 1}º)!**`
                    : `✅ **Ahora mismo estás DENTRO** (${pos + 1}º de ${st.length}, clasifican ${qualSlots}). ${cutTeam ? `Llevas **+${margin} pts** sobre el corte.` : ''} Te ${remaining === 1 ? 'queda 1 partido' : `quedan ${remaining} partidos`} de grupo.`;
            } else {
                const targetTeam = st[qualSlots - 1];
                const gap = targetTeam ? (targetTeam.points - me.points) : 0;
                advice = remaining === 0
                    ? `⚠️ Estás **${pos + 1}º** y ya terminaste tus partidos de grupo (clasifican ${qualSlots}).`
                    : `🔥 Estás **${pos + 1}º**, a **${gap} pts** del corte (${qualSlots}º). Te ${remaining === 1 ? 'queda 1 partido' : `quedan ${remaining} partidos`}: ¡ganar sumando buena diferencia de juegos es clave!`;
            }

            return {
                text: `🔮 **ANÁLISIS PLAYOFF — ${team.name}**\n(${team.cat} · Grupo ${team.grp})\n\n${advice}\n\n📊 Balance: **${me.points} pts** · ${me.won}G/${me.played}J · Dif **${me.diff >= 0 ? '+' + me.diff : me.diff}**`,
                followUps: ["🔍 Analizar a mi rival", "🏆 Horario eliminatorias", "📊 Mi clasificación", "⚖️ ¿Cómo funcionan los desempates?"]
            };
        }

        // 9. LÍDERES / INVICTOS / MEJORES PAREJAS
        if (q.includes("lider") || q.includes("invicto") || q.includes("mejor pareja") || q.includes("top")) {
            if (typeof window.getStandings !== 'function') {
                return { text: "Las clasificaciones se están cargando todavía." };
            }
            const leaders = [];
            categories.forEach(cat => {
                const grps = [...new Set(matches.filter(m => m.category === cat && (!m.stage || m.stage === 'group')).map(m => m.group))];
                grps.forEach(g => {
                    const st = window.getStandings(cat, g);
                    if (st.length && st[0].played > 0) {
                        leaders.push({ cat, grp: g, ...st[0] });
                    }
                });
            });
            if (!leaders.length) return { text: "⏳ Todavía no hay partidos finalizados para coronar líderes." };
            leaders.sort((a, b) => b.points - a.points || b.diff - a.diff);
            let out = `👑 **LÍDERES ACTUALES DEL TORNEO:**\n\n`;
            leaders.slice(0, 6).forEach(l => {
                out += `🥇 **${l.name}** (${l.cat} G.${l.grp}) → **${l.points} pts** (${l.won}G/${l.played}J, dif ${l.diff >= 0 ? '+' + l.diff : l.diff})\n`;
            });
            return {
                text: out,
                followUps: ["📈 Estadísticas en vivo", "🔥 En juego ahora", "📊 Mi clasificación", "🏆 Horario eliminatorias"]
            };
        }

        // 10. ESTADÍSTICAS EN VIVO DEL TORNEO
        if (q.includes("estadistica") || q.includes("resumen") || q.includes("cuantos partidos")) {
            const total = matches.length;
            const finished = matches.filter(m => m.status === 'finished').length;
            const live = matches.filter(m => m.status === 'live').length;
            const pending = Math.max(0, total - finished - live);
            const pct = total ? Math.round((finished / total) * 100) : 0;
            const teamsCount = this.getAllTeams(matches).length;
            return {
                text: `📈 **ESTADÍSTICAS EN VIVO DEL TORNEO:**\n\n• **Progreso:** ${pct}% completado (${finished}/${total} partidos)\n• **En pista ahora:** ${live}\n• **Pendientes:** ${pending}\n• **Categorías:** ${categories.length}\n• **Parejas activas:** ${teamsCount}`,
                followUps: ["👑 Líderes del torneo", "🔥 En juego ahora", "🏟️ Estado de pistas", "📋 Ver categorías"]
            };
        }

        // 11. VER CATEGORÍAS
        if (q.includes("categoria")) {
            let out = `📋 **CATEGORÍAS DEL TORNEO (${categories.length}):**\n\n`;
            categories.forEach(c => {
                const cMatches = matches.filter(m => m.category === c);
                const cFin = cMatches.filter(m => m.status === 'finished').length;
                out += `• **${c}**: ${cFin}/${cMatches.length} partidos jugados\n`;
            });
            return {
                text: out,
                followUps: ["👑 Líderes del torneo", "🏆 Horario eliminatorias", "📈 Estadísticas en vivo", "🔥 En juego ahora"]
            };
        }

        // 12. NORMAS ESPECÍFICAS (Desempates, Tiempo, Punto de oro, Carpa, Retrasos, Calentamiento)
        if (q.includes("desempate")) {
            return {
                text: "⚖️ **CRITERIOS DE DESEMPATE EN GRUPOS:**\n1️⃣ Puntos totales\n2️⃣ Diferencia de juegos (+/-)\n3️⃣ Enfrentamiento directo\n4️⃣ Sorteo en Carpa Central",
                followUps: ["⏱️ ¿Qué pasa si acaba el tiempo?", "⚡ Normas rápidas", "🔮 ¿Paso a eliminatorias?", "📊 Mi clasificación"]
            };
        }
        if (q.includes("acaba el tiempo") || q.includes("bocina") || q.includes("empate") || q.includes("tiempo")) {
            return {
                text: "⏱️ **FIN DE TIEMPO EN PARTIDOS:**\nCuando suena el aviso de fin de tiempo, el juego en curso **NO cuenta**, salvo que el marcador esté **empatado a juegos** (ej. 2-2 o 3-3), en cuyo caso se termina ese juego para decidir ganador.",
                followUps: ["⚡ Normas rápidas", "🎾 ¿Dónde aviso del resultado?", "⚖️ ¿Cómo funcionan los desempates?", "🏆 Mi próximo partido"]
            };
        }
        if (q.includes("resultado") || q.includes("carpa") || q.includes("aviso") || q.includes("apuntar")) {
            return {
                text: "📢 **COMUNICAR RESULTADOS:**\nAl terminar el partido, la **pareja ganadora** debe acercarse inmediatamente a la **Carpa Central** para registrar el marcador y actualizar la clasificación en vivo.",
                followUps: ["📊 Mi clasificación", "🏆 Mi próximo partido", "⚡ Normas rápidas", "🔥 En juego ahora"]
            };
        }
        if (q.includes("norma") || q.includes("punto de oro") || q.includes("regla") || q.includes("bola") || q.includes("calentamiento")) {
            return {
                text: "⚡ **RESUMEN DE NORMATIVA OFICIAL:**\n• **Punto de oro** en todos los 40-40.\n• **Duda en bola** = se repite el punto.\n• **Calentamiento**: 3 minutos máximo.\n• **Fin de tiempo**: el juego inacabado NO puntúa, salvo empate a juegos.\n• **Resultados**: el ganador avisa en Carpa Central.\n• **Desempate**: Puntos → Dif. juegos → Enfrentamiento directo → Sorteo.",
                followUps: ["⏱️ ¿Qué pasa si acaba el tiempo?", "⚖️ ¿Cómo funcionan los desempates?", "🎾 ¿Dónde aviso del resultado?", "🍖 Premios y Jamón"]
            };
        }

        // 13. PREMIOS Y SORTEO
        if (q.includes("premio") || q.includes("ganar") || q.includes("jamon") || q.includes("regalo") || q.includes("sorteo") || q.includes("cookies") || q.includes("lensa") || q.includes("sevenkarbon") || q.includes("consolacion")) {
            return {
                text: `¡Premios Espectaculares y Sorteo de Lujo! 🎁✨\n\n🏆 **PREMIOS TORNEO:**\n• **Campeones:** Paletilla de Jamón (x2)\n• **Subcampeones:** Bolsa con productos cosméticos de Laboratorios Lensa + protectores de pala SevenKarbon\n• **Americana Consolación:** Bolsa con productos cosméticos de Laboratorios Lensa + camiseta Almezheir\n\n👇 **SORTEO FINAL (Para todos los asistentes):**\n1. 🍖 **Paletilla de Jamón** (Premio Top Final)\n2. 🎾 2x Paleteros\n3. 🍟 2x Bravas + 2 refrescos\n4. 🎾 4x Toallas Babolat\n5. 🎭 Entradas teatro Impro Show (Entrada doble)\n6. 🏆 2x Americana Somos Pádel BCN gratis\n7. 🎾 2x Botes de pelotas Adidas\n8. 👕 10x Camisetas Almezheir\n9. 🍝 Caja de pasta Dori Dori\n10. 💆 2x Masajes de 30 minutos`,
                followUps: ["🏆 Horario eliminatorias", "👑 Líderes del torneo", "🔮 ¿Paso a eliminatorias?", "🏆 Mi próximo partido"]
            };
        }

        // 14. ELIMINATORIAS
        if (q.includes("eliminatoria") || q.includes("final") || q.includes("cuadro") || q.includes("cruces") || q.includes("cuartos") || q.includes("semi")) {
            let lines = ["🏆 **HORARIOS DE ELIMINATORIAS:**\n"];
            categories.forEach(cat => {
                const qm = matches.find(m => m.category === cat && m.stage === 'quarter');
                const sm = matches.find(m => m.category === cat && m.stage === 'semi');
                const fm = matches.find(m => m.category === cat && m.stage === 'final');
                const parts = [];
                if (qm) parts.push(`Cuartos: ${qm.time}`);
                if (sm) parts.push(`Semis: ${sm.time}`);
                if (fm) parts.push(`Final: ${fm.time}`);
                if (parts.length > 0) lines.push(`🔥 **${cat}:** ${parts.join(' · ')}`);
            });
            lines.push(`\n👉 Puedes ver el cuadro interactivo en la pestaña **Eliminatorias**.`);
            return {
                text: lines.join('\n'),
                followUps: ["🔮 ¿Paso a eliminatorias?", "👑 Líderes del torneo", "🍖 Premios y Jamón", "🔥 En juego ahora"]
            };
        }

        // 15. PROGRAMACIÓN TOTAL
        if (q.includes("programacion") || q.includes("horario") || q.includes("calendario")) {
            const courtsSet = new Set(matches.map(m => m.court).filter(Boolean));
            const groupTimes = matches.filter(m => !m.stage || m.stage === 'group').map(m => m.time).filter(t => t && t !== 'TBD').sort();
            const playoffTimes = matches.filter(m => m.stage && m.stage !== 'group').map(m => m.time).filter(t => t && t !== 'TBD').sort();
            const gRange = groupTimes.length ? `${groupTimes[0]} a ${groupTimes[groupTimes.length - 1]}` : 'Por definir';
            const pRange = playoffTimes.length ? `${playoffTimes[0]} a ${playoffTimes[playoffTimes.length - 1]}` : 'Por definir';
            return {
                text: `📅 **PROGRAMACIÓN GENERAL:**\n\n🏟️ **${matches.length} Partidos** en **${courtsSet.size} Pistas**\n🕐 **Fase de Grupos:** ${gRange}\n🏆 **Fase Final:** ${pRange}`,
                followUps: ["📅 Próximo turno", "🏟️ Estado de pistas", "🔥 En juego ahora", "🏆 Mi próximo partido"]
            };
        }

        // 16. CLASIFICACIÓN DE UN JUGADOR / MI CLASIFICACIÓN
        if (q.includes("clasificacion") || q.includes("puesto") || q.includes("puntos")) {
            const { team, multiple } = this.getTargetTeam(cleanName, keywords, matches);
            if (multiple.length > 1) return this.buildDisambiguationCard(cleanName, multiple, 'clasificacion');
            if (!team) {
                return { text: "📊 ¿De qué pareja o jugador quieres ver la clasificación? **Escribe el nombre** y te lo muestro al instante." };
            }
            if (typeof window.getStandings === 'function') {
                const leaderboard = window.getStandings(team.cat, team.grp);
                const pos = leaderboard.findIndex(s => s.name === team.name);
                if (pos !== -1) {
                    const s = leaderboard[pos];
                    const catGrps = new Set(matches.filter(m => m.category === team.cat && (!m.stage || m.stage === 'group')).map(m => m.group)).size;
                    const qualSlots = catGrps === 1 ? 4 : 2;
                    const isQualifying = (pos + 1) <= qualSlots;
                    const statusColor = isQualifying ? '#16a34a' : '#dc2626';
                    const statusIcon = isQualifying ? '✅' : '⚠️';
                    const rankText = (pos === 0) ? 'LÍDERES DE GRUPO' : (isQualifying ? `${pos + 1}º · ZONA PLAYOFF` : `${pos + 1}º CLASIFICADO`);

                    return {
                        html: true,
                        followUps: ["🔮 ¿Paso a eliminatorias?", "🔍 Analizar a mi rival", "🏆 Mi próximo partido", "👑 Líderes del torneo"],
                        text: `
                        <div class="bot-rank-card">
                            <div class="brc-head">
                                <div>
                                    <div class="brc-cat">${this.escape(team.cat)} · GRUPO ${this.escape(team.grp)}</div>
                                    <div class="brc-name">${this.escape(team.name)}</div>
                                </div>
                                <div class="brc-pos" style="color:${statusColor}">${pos + 1}º</div>
                            </div>
                            <div class="brc-grid">
                                <div class="brc-stat"><span>PTS</span><strong>${s.points}</strong></div>
                                <div class="brc-stat"><span>JUG</span><strong>${s.played}</strong></div>
                                <div class="brc-stat"><span>GAN</span><strong style="color:#16a34a">${s.won}</strong></div>
                                <div class="brc-stat"><span>DIF</span><strong style="color:${s.diff >= 0 ? '#16a34a' : '#dc2626'}">${s.diff >= 0 ? '+' : ''}${s.diff}</strong></div>
                            </div>
                            <div class="brc-badge" style="background:${statusColor}18;color:${statusColor};border-color:${statusColor}44">
                                ${statusIcon} ${rankText}
                            </div>
                        </div>`
                    };
                }
            }
        }

        // 17. MI PRÓXIMO PARTIDO / BÚSQUEDA DE JUGADOR
        if ((q.includes("proximo") && q.includes("partido")) || q.includes("cuando juego") || cleanName.length >= 3) {
            const { team, multiple } = this.getTargetTeam(cleanName, keywords, matches);
            if (multiple.length > 1) return this.buildDisambiguationCard(cleanName, multiple);
            if (team) {
                return {
                    text: this.buildPlayerMatchesResponse(team.name, matches),
                    followUps: ["🔍 Analizar a mi rival", "📊 Mi clasificación", "🔮 ¿Paso a eliminatorias?", "⚡ Normas rápidas"]
                };
            }
            if (cleanName.length >= 3) {
                return {
                    text: `Mmm... no encuentro a ninguna pareja llamada **"${cleanName}"** 🤔.\n\nPrueba a escribir solo el **nombre** o el **apellido**, o pregunta por una **pista** (ej. *Pista 2*) o una **hora** (ej. *16:30*).`,
                    followUps: ["🔥 En juego ahora", "📅 Próximo turno", "👑 Líderes del torneo", "📋 Ver categorías"]
                };
            }
            return {
                text: "¡Claro! 🎾 Para decirte cuándo juegas, **escribe tu nombre** o selecciona tu pareja en **Inicio**."
            };
        }

        // FALLBACK INTELIGENTE
        return {
            text: "No te he pillado del todo 😅, ¡pero puedo responderte casi cualquier cosa del torneo!\n\nPrueba escribiendo:\n• Un **nombre** (ej. *Oscar*)\n• Una **pista** (ej. *Pista 3*)\n• Una **hora** (ej. *16:30*)\n• O toca cualquiera de las sugerencias de abajo 👇",
            followUps: ["🏆 Mi próximo partido", "🔥 En juego ahora", "🔮 ¿Paso a eliminatorias?", "👑 Líderes del torneo", "⚡ Normas rápidas"]
        };
    }

    buildPlayerMatchesResponse(teamName, matches) {
        const results = matches.filter(m => m.teamA === teamName || m.teamB === teamName);
        const upcoming = results.filter(m => m.status !== 'finished').sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        const finished = results.filter(m => m.status === 'finished');

        let response = `🎾 **PARTIDOS DE "${teamName}":**\n\n`;

        if (upcoming.length > 0) {
            response += `👇 **PRÓXIMOS:**\n`;
            upcoming.forEach(m => {
                const rival = m.teamA === teamName ? m.teamB : m.teamA;
                const timeInfo = m.status === 'live' ? "🔴 **EN JUEGO AHORA**" : `🕒 **${m.time}**`;
                response += `• vs **${rival}**\n  📍 ${m.court} | ${timeInfo}\n`;
            });
            response += `\n`;
        } else if (finished.length > 0) {
            response += `✅ **Fase completada:** no hay partidos pendientes ahora mismo.\n\n`;
        }

        if (finished.length > 0) {
            response += `📊 **RESULTADOS:**\n`;
            finished.slice(0, 5).forEach(m => {
                const isTeamA = m.teamA === teamName;
                const myScore = isTeamA ? m.scoreA : m.scoreB;
                const rivalScore = isTeamA ? m.scoreB : m.scoreA;
                const rival = isTeamA ? m.teamB : m.teamA;
                const icon = (myScore > rivalScore) ? "🏆" : "❌";
                response += `${icon} vs **${rival}** → **${myScore}-${rivalScore}**\n`;
            });
        }

        return response.trim();
    }
}

document.addEventListener('DOMContentLoaded', () => { window.padelBot = new PadelBot(); });
