/**
 * SomosPadel BCN - Tu compañero del torneo
 * Búsqueda Inteligente conectada en tiempo real con window.tournamentData
 */

class PadelBot {
    constructor() {
        this.isOpen = false;
        this.bubbleDismissed = false;
        this.bubbleTimer = null;
        this.bubblePhrases = [
            "¡Tócame! Prometo no fallar el punto de oro 😅🎾",
            "Psst... aquí tienes TODO el torneo a 1 clic ⚡",
            "¿Un globo al cristal? Mejor clícame a mí 👀",
            "¿Quién se lleva la paletilla de jamón? 🍖 ¡Entra!",
            "¡No me dejes en visto! Púlsame y te digo tu pista 😂",
            "¿Te pierdes? ¡Soy tu GPS del torneo! 🧭🎾",
            "¡Tócame para saber tus opciones de playoff! 🔮",
            "¿Buscas tu pista o rival? ¡Te lo chivo al instante! 🏆",
            "¿Dudas con normas, agua o horarios? ¡Pregúntame! 💬"
        ];
        this.bubbleIdx = 0;
        this.suggestions = [
            "🏆 Mi próximo partido",
            "🔥 En juego ahora",
            "📊 Mi clasificación",
            "⚡ Normas rápidas",
            "🍖 Premios y Jamón",
            "📅 Próximo turno"
        ];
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

        // Primer pop-up rápido a los 1.4s y rotación cada 14s para atraer clics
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
                        <span><strong>${matches.length - finishedCount - liveCount}</strong> pendientes</span>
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
                        <span><div class="online-dot"></div> Accesos rápidos y asistente en vivo</span>
                    </div>
                    <button type="button" id="bot-close-btn" class="bot-close-btn" aria-label="Cerrar asistente">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div id="bot-live-summary" class="bot-live-summary"></div>

                <div class="bot-quick-nav" aria-label="Accesos rápidos del torneo">
                    <div class="bqn-title"><i class="fas fa-bolt"></i> ACCESO DIRECTO</div>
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

                <div id="bot-messages" class="bot-messages"></div>
                <div class="bot-suggestions" id="bot-suggestions"></div>

                <div class="bot-input-area">
                    <input type="text" id="bot-input" placeholder="Pregunta por un jugador, pista o norma...">
                    <button id="bot-send" class="bot-send-btn" aria-label="Enviar">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', botHTML);
        this.renderSuggestions();
    }

    addEventListeners() {
        const closeBtn = document.getElementById('bot-close-btn');
        const backdrop = document.getElementById('padel-bot-backdrop');
        if (closeBtn) closeBtn.addEventListener('click', () => this.closeWindow());
        if (backdrop) backdrop.addEventListener('click', () => this.closeWindow());

        document.querySelectorAll('[data-bot-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-bot-tab');
                if (typeof window.switchDashboardTab === 'function') {
                    window.switchDashboardTab(tab);
                }
                this.closeWindow();
            });
        });

        document.querySelectorAll('[data-bot-action="live"]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (typeof window.switchDashboardTab === 'function') {
                    window.switchDashboardTab('schedule');
                }
                this.closeWindow();
            });
        });

        document.getElementById('bot-send').addEventListener('click', () => this.handleUserInput());
        document.getElementById('bot-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUserInput();
        });
        document.getElementById('bot-suggestions').addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion-tag')) {
                this.handleUserInput(e.target.innerText);
            }
        });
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

    welcomeMessage() {
        setTimeout(() => {
            this.addMessage("bot", "¡Hola! 👋 Soy tu compañero de **SomosPadel Barcelona**. Estoy aquí para echarte una mano.\n\n¿Quieres saber cuándo juegas, ver la programación completa de las pistas o cómo van las eliminatorias? ¡Dime qué necesitas!");
        }, 800);
    }

    addMessage(sender, text, isRawHtml = false) {
        const container = document.getElementById('bot-messages');
        const msgDiv = document.createElement('div');
        msgDiv.className = `msg msg-${sender}`;
        if (isRawHtml) {
            msgDiv.innerHTML = text;
        } else {
            const safe = this.escape(text);
            msgDiv.innerHTML = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
        }
        container.appendChild(msgDiv);
        container.scrollTop = container.scrollHeight;
    }

    renderSuggestions() {
        const container = document.getElementById('bot-suggestions');
        container.innerHTML = this.suggestions.map(s => `<div class="suggestion-tag">${this.escape(s)}</div>`).join('');
    }

    normalize(text) {
        return text ? text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : "";
    }

    async handleUserInput(textOverride = null) {
        try {
            const input = document.getElementById('bot-input');
            const val = textOverride || input.value.trim();
            if (!val) return;
            input.value = '';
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
                }
            }, 350);
        } catch (e) {
            console.error("Chatbot Error:", e);
        }
    }

    async processAI(query) {
        const q = this.normalize(query);
        const data = window.tournamentData || {};
        const matches = Array.isArray(data.matches) ? data.matches : [];
        const matchesCount = matches.length;

        const fillerWords = [
            "proximo", "partido", "cuando", "juego", "mi", "horario", "pista", "donde",
            "clasificacion", "puntos", "puesto", "posicion", "de", "la", "el", "los",
            "las", "a", "en", "para", "buscar", "jugador", "hola", "me", "llamo", "soy",
            "ver", "dime", "total"
        ];

        const keywords = q.split(/\s+/).filter(word => !fillerWords.includes(word) && word.length >= 3);
        const cleanName = keywords.join(" ").trim();

        // 1. SALUDO
        if (q === "hola" || q === "buenos dias" || q === "buenas tardes") {
            return "¡Hola! 👋 Soy tu compañero de pista. Para empezar, dime: ¿Cómo te llamas? (O pulsa uno de los botones de abajo 👇)";
        }

        // 1B. PARTIDOS EN JUEGO AHORA
        if (q.includes("en juego") || q.includes("ahora") || q.includes("directo")) {
            const live = matches.filter(m => m.status === 'live');
            if (!live.length) {
                const nextP = matches.filter(m => m.status === 'pending' && m.time && m.time !== 'TBD').sort((a, b) => a.time.localeCompare(b.time));
                if (nextP.length) {
                    return `⏸️ Ahora mismo no hay partidos en juego.\n\n⏰ El próximo turno empieza a las **${nextP[0].time}** (${nextP.filter(m => m.time === nextP[0].time).length} pistas).`;
                }
                return "⏸️ No hay partidos en juego en este momento.";
            }
            let out = `🔴 **${live.length} PARTIDOS EN JUEGO AHORA:**\n\n`;
            live.slice(0, 6).forEach(m => {
                out += `• **${m.court}** (${m.category}): ${m.teamA} **${m.scoreA ?? 0}-${m.scoreB ?? 0}** ${m.teamB}\n`;
            });
            return out;
        }

        // 1C. NORMAS RÁPIDAS
        if (q.includes("norma") || q.includes("punto de oro") || q.includes("regla") || q.includes("tiempo")) {
            return "⚡ **RESUMEN DE NORMATIVA OFICIAL:**\n• **Punto de oro** en todos los 40-40.\n• **Duda en bola** = se repite el punto.\n• **Fin de tiempo**: el juego inacabado NO puntúa, salvo empate a juegos (ej. 2-2), donde sí desempata.\n• **Resultados**: el ganador avisa en Carpa Central.\n• **Desempate grupo**: Puntos → Dif. juegos → Enfrentamiento directo → Sorteo.";
        }

        // 1D. PRÓXIMO TURNO GENERAL
        if (q.includes("proximo turno")) {
            const nextP = matches.filter(m => m.status === 'pending' && m.time && m.time !== 'TBD').sort((a, b) => a.time.localeCompare(b.time));
            if (!nextP.length) return "✅ ¡Ya no quedan turnos pendientes en la programación!";
            const t = nextP[0].time;
            const list = nextP.filter(m => m.time === t);
            let out = `⏰ **PRÓXIMO TURNO (${t}h):**\n\n`;
            list.slice(0, 6).forEach(m => {
                out += `• **${m.court}** (${m.category}): ${m.teamA} vs ${m.teamB}\n`;
            });
            return out;
        }

        // 2. PRÓXIMO PARTIDO (Si hay pareja favorita guardada, responder directo!)
        if ((q.includes("proximo") && q.includes("partido")) || q === "proximo partido") {
            const savedFav = localStorage.getItem('somospadel_my_team');
            if (cleanName.length < 3 && savedFav) {
                return this.buildPlayerMatchesResponse(savedFav, matches);
            }
            if (cleanName.length < 3) {
                return "¡Claro! 🎾 Para decirte cuándo juegas, necesito saber quién eres.\n\n👉 **Escribe tu nombre** (o selecciona tu pareja en la barra superior **Mi Pareja**) y te lo busco ahora mismo.";
            }
        }

        // 3. CLASIFICACIÓN
        if (q.includes("clasificacion") || q === "ver clasificacion") {
            const savedFav = localStorage.getItem('somospadel_my_team');
            const targetKeywords = cleanName.length >= 3
                ? keywords
                : (savedFav ? this.normalize(savedFav).split(/\s+/).filter(w => w.length >= 2) : []);

            if (targetKeywords.length === 0) {
                return "¡Vamos a ver esos números! 📊\n\n¿De qué pareja o jugador quieres ver la clasificación? **Escribe el nombre** y te digo en qué puesto vais.";
            }

            const foundMatches = matches.filter(m => {
                const tA = this.normalize(m.teamA);
                const tB = this.normalize(m.teamB);
                return targetKeywords.every(kw => tA.includes(kw)) || targetKeywords.every(kw => tB.includes(kw));
            });

            let uniqueTeams = [];
            foundMatches.forEach(m => {
                if (m.stage && m.stage !== 'group') return;
                const tA = this.normalize(m.teamA);
                if (targetKeywords.every(kw => tA.includes(kw))) uniqueTeams.push({ name: m.teamA, cat: m.category, grp: m.group });
                const tB = this.normalize(m.teamB);
                if (targetKeywords.every(kw => tB.includes(kw))) uniqueTeams.push({ name: m.teamB, cat: m.category, grp: m.group });
            });

            uniqueTeams = uniqueTeams.filter((t, index, self) =>
                index === self.findIndex(x => x.name === t.name && x.cat === t.cat)
            );

            if (uniqueTeams.length > 1) {
                let msg = `🤔 He encontrado varias parejas para **"${cleanName}"**. ¿A cuál te refieres?\n\n`;
                uniqueTeams.slice(0, 5).forEach((t, i) => {
                    msg += `${i + 1}. **${t.name}** (${t.cat} - G.${t.grp})\n`;
                });
                msg += `\nPor favor, especifica un poco más el nombre.`;
                return msg;
            }

            const target = uniqueTeams[0];
            if (target && typeof window.getStandings === 'function') {
                const leaderboard = window.getStandings(target.cat, target.grp);
                const pos = leaderboard.findIndex(s => s.name === target.name);

                if (pos !== -1) {
                    const s = leaderboard[pos];
                    const catGrps = new Set(matches.filter(m => m.category === target.cat && (!m.stage || m.stage === 'group')).map(m => m.group)).size;
                    const qualSlots = catGrps === 1 ? 4 : 2;
                    const isQualifying = (pos + 1) <= qualSlots;
                    const statusColor = isQualifying ? '#22c55e' : '#ef4444';
                    const statusIcon = isQualifying ? '✅' : '⚠️';
                    const rankText = (pos === 0) ? 'LÍDERES DE GRUPO' : `${pos + 1}º CLASIFICADO`;

                    return {
                        html: true,
                        text: `
                        <div style="background: #ffffff; border-radius: 12px; padding: 12px; border: 1px solid #cbd5e1; margin-top: 5px; color: #0f172a;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; gap: 8px;">
                                <div style="flex: 1;">
                                    <div style="font-size: 0.78rem; color: #475569; font-weight: 700; text-transform: uppercase;">${this.escape(target.cat)} · GRUPO ${this.escape(target.grp)}</div>
                                    <div style="font-weight: 800; font-size: 1.05rem; color: #0f172a; line-height: 1.25;">${this.escape(target.name)}</div>
                                </div>
                                <div style="text-align: right;">
                                    <div style="font-size: 0.72rem; color: ${statusColor}; font-weight: 800; margin-bottom: 2px;">POSICIÓN</div>
                                    <div style="font-size: 1.7rem; font-weight: 900; color: ${statusColor}; line-height: 1;">${pos + 1}º</div>
                                </div>
                            </div>
                            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px;">
                                <div style="background: #f5f3ff; padding: 6px; border-radius: 6px; text-align: center; border: 1px solid #ddd6fe;">
                                    <div style="font-size: 0.72rem; color: #5b21b6; font-weight: 700;">PTS</div>
                                    <div style="font-weight: 900; font-size: 1.1rem; color: #1e1b4b;">${s.points}</div>
                                </div>
                                <div style="background: #f8fafc; padding: 6px; border-radius: 6px; text-align: center; border: 1px solid #e2e8f0;">
                                    <div style="font-size: 0.72rem; color: #475569; font-weight: 700;">JUG</div>
                                    <div style="font-weight: 800; font-size: 1rem; color: #0f172a;">${s.played}</div>
                                </div>
                                <div style="background: #f0fdf4; padding: 6px; border-radius: 6px; text-align: center; border: 1px solid #bbf7d0;">
                                    <div style="font-size: 0.72rem; color: #166534; font-weight: 700;">G</div>
                                    <div style="font-weight: 800; font-size: 1rem; color: #15803d;">${s.won}</div>
                                </div>
                                <div style="background: #f8fafc; padding: 6px; border-radius: 6px; text-align: center; border: 1px solid #e2e8f0;">
                                    <div style="font-size: 0.72rem; color: #475569; font-weight: 700;">DIF</div>
                                    <div style="font-weight: 800; font-size: 1rem; color: ${s.diff >= 0 ? '#15803d' : '#dc2626'};">${s.diff >= 0 ? '+' : ''}${s.diff}</div>
                                </div>
                            </div>
                            <div style="background: ${statusColor}18; color: ${statusColor}; padding: 8px; border-radius: 8px; font-size: 0.86rem; font-weight: 800; text-align: center; border: 1px solid ${statusColor}44; display: flex; align-items: center; justify-content: center; gap: 6px;">
                                <span>${statusIcon}</span>
                                <span>${rankText}</span>
                            </div>
                        </div>`
                    };
                }
            }
        }

        // 4. ELIMINATORIAS (Calculado dinámicamente desde tournamentData)
        if (q.includes("eliminatoria") || q.includes("final") || q.includes("cuadro") || q.includes("cruces")) {
            const cats = data.categories || [];
            let lines = ["¡La fase decisiva! 🏆 Horarios oficiales actuales:\n"];
            cats.forEach(cat => {
                const qm = matches.find(m => m.category === cat && m.stage === 'quarter');
                const sm = matches.find(m => m.category === cat && m.stage === 'semi');
                const fm = matches.find(m => m.category === cat && m.stage === 'final');
                const parts = [];
                if (qm) parts.push(`Cuartos: ${qm.time}`);
                if (sm) parts.push(`Semis: ${sm.time}`);
                if (fm) parts.push(`Final: ${fm.time}`);
                if (parts.length > 0) {
                    lines.push(`🔥 **${cat}:** ${parts.join(' · ')}`);
                }
            });
            lines.push(`\n👉 Mira el cuadro completo en la pestaña **"Eliminatorias"**.`);
            return lines.join('\n');
        }

        // 5. PREMIOS
        if (q.includes("premio") || q.includes("ganar") || q.includes("jamon") || q.includes("regalo") || q.includes("sorteo")) {
            return `¡Premios Espectaculares y Sorteo de Lujo! 🎁✨\n\n👇 **SORTEO FINAL (Para todos los asistentes):**\n1. 🍖 **Paletilla de Jamón**\n2. 🏥 Exploración biomecánica\n3. 🧢 2x Gorras Dormilona\n4. 🧥 Sudadera Dormilona\n5. 👕 Camiseta Urban Dormilona\n6. 🧥 Sudadera Shot to Kill\n7. 👕 Camiseta Shot to Kill\n8. 🎽 Prenda Shot to Kill\n9. 🍻 Dos bebidas + Bravas\n10. 🧦 4x Packs de Calcetines Cromos\n\n🏆 **PREMIOS TORNEO:**\n- **Campeones:** Paletilla de Jamón (x2)\n- **Subcampeones:** Pack Cookies Luvidocookies (x2)`;
        }

        // 6. PROGRAMACIÓN TOTAL (Dinámica)
        if (q.includes("programacion") || q.includes("horario") || q.includes("calendario")) {
            const courtsSet = new Set(matches.map(m => m.court).filter(Boolean));
            const groupTimes = matches.filter(m => !m.stage || m.stage === 'group').map(m => m.time).filter(t => t && t !== 'TBD').sort();
            const playoffTimes = matches.filter(m => m.stage && m.stage !== 'group').map(m => m.time).filter(t => t && t !== 'TBD').sort();
            const gRange = groupTimes.length ? `${groupTimes[0]} a ${groupTimes[groupTimes.length - 1]}` : 'Por definir';
            const pRange = playoffTimes.length ? `${playoffTimes[0]} a ${playoffTimes[playoffTimes.length - 1]}` : 'Por definir';

            return `El torneo está on fire 🔥:\n\n🏟️ **${matchesCount} Partidos** programados en **${courtsSet.size} Pistas**.\n\n🕐 **Fase de Grupos:** ${gRange}\n🕒 **Fase Final:** ${pRange}\n\nPulsa en la pestaña **"Programación"** para ver el cuadrante completo.`;
        }

        // 7. BÚSQUEDA DE JUGADOR
        if (cleanName.length >= 3) {
            const results = matches.filter(m => {
                const tA = this.normalize(m.teamA);
                const tB = this.normalize(m.teamB);
                return keywords.every(kw => tA.includes(kw)) || keywords.every(kw => tB.includes(kw));
            });

            if (results.length > 0) {
                const uniqueNames = [...new Set(results.map(m => {
                    const tA = this.normalize(m.teamA);
                    return keywords.every(kw => tA.includes(kw)) ? m.teamA : m.teamB;
                }))];

                if (uniqueNames.length > 1) {
                    let msg = `🤔 Encuentro varias parejas para **"${cleanName}"**:\n`;
                    uniqueNames.slice(0, 5).forEach(name => { msg += `- ${name}\n`; });
                    msg += `\nPor favor, especifica un poco más el nombre.`;
                    return msg;
                }

                return this.buildPlayerMatchesResponse(uniqueNames[0], matches);
            }
            return `Mmm... no encuentro a nadie llamado **"${cleanName}"** 🤔.\n\nPrueba a escribir solo el nombre o el apellido.`;
        }

        return "No te he entendido del todo... 😅\n\nPrueba a decirme **tu nombre**, preguntar por **premios** o ver la **clasificación**.";
    }

    buildPlayerMatchesResponse(teamName, matches) {
        const results = matches.filter(m => m.teamA === teamName || m.teamB === teamName);
        const upcoming = results.filter(m => m.status !== 'finished');
        const finished = results.filter(m => m.status === 'finished');

        let response = `¡Oído cocina! 🎾 Aquí tienes los partidos de **"${teamName}"**:\n\n`;

        if (upcoming.length > 0) {
            response += `👇 **PRÓXIMOS PARTIDOS:**\n`;
            upcoming.forEach(m => {
                const isTeamA = m.teamA === teamName;
                const rival = isTeamA ? m.teamB : m.teamA;
                const timeInfo = m.status === 'live' ? "🔴 **EN JUEGO AHORA**" : `🕒 **${m.time}**`;
                response += `🎾 vs **${rival}**\n📍 ${m.court} | ${timeInfo}\n\n`;
            });
        } else if (finished.length > 0) {
            response += `✅ **Fase Completada:**\nNo hay partidos pendientes ahora mismo.\n\n`;
        }

        if (finished.length > 0) {
            response += `📊 **Resultados:**\n`;
            finished.slice(0, 4).forEach(m => {
                const isTeamA = m.teamA === teamName;
                const myScore = isTeamA ? m.scoreA : m.scoreB;
                const rivalScore = isTeamA ? m.scoreB : m.scoreA;
                const rival = isTeamA ? m.teamB : m.teamA;
                const icon = (myScore > rivalScore) ? "🏆" : "❌";
                response += `${icon} vs **${rival}** → **${myScore}-${rivalScore}**\n`;
            });
        }

        return response;
    }
}

document.addEventListener('DOMContentLoaded', () => { window.padelBot = new PadelBot(); });
