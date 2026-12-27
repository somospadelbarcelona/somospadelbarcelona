/**
 * SOMOSPADEL BARCELONA — PREMIER PRO FEATURES MODULE
 * 1. Próximo Partido + Cuenta Atrás + Aviso 10 min antes
 * 2. Compartir Resultado en 1 Toque (Canvas 1080x1920 para Instagram Stories / WhatsApp)
 * 3. Radar "Pistas Ahora" (En Directo + A Continuación)
 * 4. Calculadora "Qué necesito para pasar a Playoffs"
 * 5. Club & Servicios (Maps, Wi-Fi, WhatsApp Organización, Normativa)
 */
(function () {
    'use strict';

    const CLUB_CONFIG = {
        name: 'SomosPádel Barcelona',
        mapsUrl: 'https://www.google.com/maps/search/?api=1&query=SomosPadel+Barcelona',
        wifiName: 'SOMOSPADEL_OPEN',
        wifiPass: 'PADEL2026',
        whatsappUrl: 'https://wa.me/?text=Hola%20organizaci%C3%B3n%205%C2%BA%20Open%20SomosP%C3%A1del%20BCN'
    };

    let countdownTimer = null;
    let alertScheduledKey = null;
    let alertTimeoutId = null;
    let currentTipIndex = 0;

    const PLAYER_TIPS = [
        { icon: 'fa-bell', text: 'Pulsa <b>"Avisarme 10 min antes"</b> en tu próximo partido y el móvil te avisará antes de entrar a pista.' },
        { icon: 'fa-instagram', fab: true, text: 'Al terminar tu partido, pulsa <b>"Compartir Story"</b> para generar la imagen oficial con tu marcador para Instagram o WhatsApp.' },
        { icon: 'fa-broadcast-tower', text: 'Consulta el <b>Radar · Pistas Ahora</b> para ver qué se está jugando y quién entra justo después en cada pista.' },
        { icon: 'fa-calculator', text: 'La <b>Calculadora de Playoffs</b> te dice en tiempo real cuántos puntos o juegos necesitáis para clasificaros.' },
        { icon: 'fa-search', text: 'Usa la <b>lupa superior</b> para encontrar en 1 segundo cualquier jugador, pista o partido del torneo.' }
    ];

    function buildPlayerTipHtml(myTeam) {
        if (localStorage.getItem('sp_pro_tip_dismissed') === '1') return '';
        if (!myTeam) {
            return `
                <div class="sp-pro-tip" id="sp-pro-tip">
                    <div class="sp-pro-tip-icon"><i class="fas fa-lightbulb"></i></div>
                    <div class="sp-pro-tip-body">
                        <span class="sp-pro-tip-tag">CONSEJO RÁPIDO</span>
                        <p>Selecciona tu pareja en <b>Mi Torneo</b> (o con la lupa 🔍) para activar tu cuenta atrás, avisos de pista y calculadora de playoffs.</p>
                    </div>
                    <button type="button" class="sp-pro-tip-close" id="sp-tip-close-btn" aria-label="Ocultar consejo" title="No volver a mostrar">&times;</button>
                </div>
            `;
        }
        const tip = PLAYER_TIPS[currentTipIndex % PLAYER_TIPS.length];
        const iconClass = tip.fab ? `fab ${tip.icon}` : `fas ${tip.icon}`;
        return `
            <div class="sp-pro-tip" id="sp-pro-tip">
                <div class="sp-pro-tip-icon"><i class="${iconClass}"></i></div>
                <div class="sp-pro-tip-body">
                    <span class="sp-pro-tip-tag">CONSEJO RÁPIDO · ${(currentTipIndex % PLAYER_TIPS.length) + 1}/${PLAYER_TIPS.length}</span>
                    <p>${tip.text}</p>
                </div>
                <div class="sp-pro-tip-controls">
                    <button type="button" class="sp-pro-tip-next" id="sp-tip-next-btn" title="Siguiente consejo">Siguiente &rsaquo;</button>
                    <button type="button" class="sp-pro-tip-close" id="sp-tip-close-btn" aria-label="Ocultar consejo" title="No volver a mostrar">&times;</button>
                </div>
            </div>
        `;
    }

    function getMatches() {
        return (window.tournamentData && Array.isArray(window.tournamentData.matches))
            ? window.tournamentData.matches
            : [];
    }

    function getMyTeam() {
        return (localStorage.getItem('somospadel_my_team') || '').trim();
    }

    function parseMatchTimeToday(timeStr) {
        if (!timeStr || typeof timeStr !== 'string') return null;
        const m = timeStr.match(/(\d{1,2}):(\d{2})/);
        if (!m) return null;
        const now = new Date();
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(m[1], 10), parseInt(m[2], 10), 0);
        return dt;
    }

    function formatCountdown(ms) {
        if (ms <= 0) return '¡A pista ahora!';
        const totalMin = Math.floor(ms / 60000);
        const h = Math.floor(totalMin / 60);
        const m = totalMin % 60;
        const s = Math.floor((ms % 60000) / 1000);
        if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
        return `${m}m ${String(s).padStart(2, '0')}s`;
    }

    function showProToast(msg) {
        let toast = document.getElementById('sp-pro-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'sp-pro-toast';
            toast.className = 'sp-pro-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = msg;
        toast.classList.add('is-visible');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('is-visible'), 3200);
    }

    // --- 1. PRÓXIMO PARTIDO + AVISO 10 MIN ---
    function getMyTeamNextOrLiveMatch(matches, myTeam) {
        if (!myTeam) return null;
        const mine = matches.filter(m => m.teamA === myTeam || m.teamB === myTeam);
        const live = mine.find(m => m.status === 'live');
        if (live) return { match: live, type: 'live' };
        const pending = mine
            .filter(m => m.status !== 'finished')
            .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        if (pending.length > 0) return { match: pending[0], type: 'next' };
        const finished = mine.filter(m => m.status === 'finished');
        if (finished.length > 0) return { match: finished[finished.length - 1], type: 'last' };
        return null;
    }

    function scheduleTenMinAlert(match) {
        const dt = parseMatchTimeToday(match.time);
        const key = `${match.id || match.time}-${match.court}`;
        if (alertScheduledKey === key) {
            showProToast('⏰ Ya tienes el aviso activado para este partido.');
            return;
        }

        const fireAlert = () => {
            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
            const text = `¡En 10 min juegas en ${match.court || 'tu pista'} (${match.time || ''})!`;
            showProToast('🎾 ' + text);
            if ('Notification' in window && Notification.permission === 'granted') {
                try {
                    new Notification('SomosPádel BCN · ¡A pista!', {
                        body: text,
                        icon: 'logo-somospadel-bcn.png'
                    });
                } catch (_) { /* ignore */ }
            }
        };

        const arm = () => {
            clearTimeout(alertTimeoutId);
            alertScheduledKey = key;
            if (!dt) {
                showProToast('🔔 Aviso activado para tu próximo partido.');
                return;
            }
            const delay = dt.getTime() - Date.now() - 10 * 60 * 1000;
            if (delay <= 0) {
                fireAlert();
            } else {
                alertTimeoutId = setTimeout(fireAlert, delay);
                showProToast(`🔔 Te avisaremos 10 min antes (${match.time} · ${match.court || 'Pista'})`);
            }
            renderProSuite();
        };

        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().finally(arm);
        } else {
            arm();
        }
    }

    // --- 2. GENERADOR TARJETA STORY (1080x1920) ---
    function openStoryShareModal(match) {
        if (!match) {
            showProToast('Selecciona primero tu pareja o espera a tener un partido.');
            return;
        }
        let modal = document.getElementById('sp-story-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'sp-story-modal';
            modal.className = 'sp-story-modal';
            modal.innerHTML = `
                <div class="sp-story-dialog">
                    <div class="sp-story-head">
                        <strong><i class="fab fa-instagram"></i> Tarjeta Story · SomosPádel BCN</strong>
                        <button type="button" class="sp-story-close" aria-label="Cerrar">&times;</button>
                    </div>
                    <div class="sp-story-preview-wrap">
                        <canvas id="sp-story-canvas" width="1080" height="1920"></canvas>
                    </div>
                    <div class="sp-story-actions">
                        <button type="button" id="sp-story-share-btn" class="sp-btn-volt"><i class="fas fa-share-alt"></i> Compartir ahora</button>
                        <button type="button" id="sp-story-dl-btn" class="sp-btn-obsidian"><i class="fas fa-download"></i> Guardar PNG</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal || e.target.closest('.sp-story-close')) {
                    modal.classList.remove('is-open');
                }
            });
        }

        const canvas = document.getElementById('sp-story-canvas');
        drawStoryCard(canvas, match);
        modal.classList.add('is-open');

        document.getElementById('sp-story-dl-btn').onclick = () => {
            const a = document.createElement('a');
            a.download = `SomosPadelBCN_${(match.teamA || 'partido').replace(/\s+/g, '_')}.png`;
            a.href = canvas.toDataURL('image/png');
            a.click();
            showProToast('✅ Imagen guardada para subir a Instagram o WhatsApp');
        };

        document.getElementById('sp-story-share-btn').onclick = async () => {
            try {
                const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
                const file = new File([blob], 'somospadel-bcn-story.png', { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        title: '5º Open SomosPádel BCN',
                        text: `🎾 ${match.teamA} vs ${match.teamB} · #SomosPadelBCN`,
                        files: [file]
                    });
                } else {
                    document.getElementById('sp-story-dl-btn').click();
                }
            } catch (_) {
                /* user cancelled */
            }
        };
    }

    function drawStoryCard(canvas, match) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        // Fondo Obsidian Premier Pro
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#070c16');
        bg.addColorStop(0.55, '#0b111d');
        bg.addColorStop(1, '#111c30');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Halo Volt superior
        const glow = ctx.createRadialGradient(W * 0.5, 340, 20, W * 0.5, 340, 520);
        glow.addColorStop(0, 'rgba(204, 255, 0, 0.22)');
        glow.addColorStop(1, 'rgba(204, 255, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // Marco fino Volt
        ctx.strokeStyle = 'rgba(204, 255, 0, 0.35)';
        ctx.lineWidth = 4;
        ctx.strokeRect(48, 48, W - 96, H - 96);

        // Cabecera
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ccff00';
        ctx.font = '900 42px Outfit, sans-serif';
        ctx.fillText('5º OPEN SOMOSPÁDEL BCN', W / 2, 190);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 30px Outfit, sans-serif';
        const meta = `${match.category || 'OPEN'}  ·  ${match.court || 'PISTA'}  ·  ${match.time || ''}`;
        ctx.fillText(meta.toUpperCase(), W / 2, 248);

        // Pelota estilizada
        ctx.beginPath();
        ctx.arc(W / 2, 410, 74, 0, Math.PI * 2);
        ctx.fillStyle = '#ccff00';
        ctx.fill();
        ctx.fillStyle = '#0b111d';
        ctx.font = '900 32px Outfit, sans-serif';
        ctx.fillText('SP BCN', W / 2, 422);

        // Tarjeta central marcador
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(90, 580, W - 180, 740);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 2;
        ctx.strokeRect(90, 580, W - 180, 740);

        const sA = match.scoreA !== undefined && match.scoreA !== null && match.scoreA !== '' ? String(match.scoreA) : '-';
        const sB = match.scoreB !== undefined && match.scoreB !== null && match.scoreB !== '' ? String(match.scoreB) : '-';

        // Pareja A
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 48px Outfit, sans-serif';
        ctx.fillText((match.teamA || 'Pareja A').slice(0, 26), W / 2, 720);

        // Marcador gigante Volt
        ctx.fillStyle = '#ccff00';
        ctx.font = '900 170px Outfit, sans-serif';
        ctx.fillText(`${sA}  -  ${sB}`, W / 2, 975);

        // Pareja B
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 48px Outfit, sans-serif';
        ctx.fillText((match.teamB || 'Pareja B').slice(0, 26), W / 2, 1170);

        // Estado pill
        const statusText = match.status === 'finished' ? 'FINALIZADO' : (match.status === 'live' ? 'EN DIRECTO' : 'PRÓXIMO PARTIDO');
        ctx.fillStyle = match.status === 'live' ? '#e11d48' : '#ccff00';
        ctx.fillRect(W / 2 - 190, 1410, 380, 76);
        ctx.fillStyle = match.status === 'live' ? '#ffffff' : '#0b111d';
        ctx.font = '900 32px Outfit, sans-serif';
        ctx.fillText(statusText, W / 2, 1460);

        // Footer
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 32px Outfit, sans-serif';
        ctx.fillText('#SomosPadelBCN · App Oficial del Torneo', W / 2, 1780);
    }

    // --- 3. RADAR PISTAS AHORA ---
    function buildCourtRadar(matches) {
        const byCourt = {};
        matches.forEach(m => {
            const court = m.court || 'Sin pista';
            if (!byCourt[court]) byCourt[court] = [];
            byCourt[court].push(m);
        });

        const courts = Object.keys(byCourt).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        const cards = [];

        courts.forEach(court => {
            const list = byCourt[court];
            const live = list.find(m => m.status === 'live');
            const pending = list
                .filter(m => m.status !== 'finished' && m !== live)
                .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
            const next = pending[0] || null;
            if (live || next) {
                cards.push({ court, live, next });
            }
        });

        return cards.slice(0, 6);
    }

    // --- 4. CALCULADORA PLAYOFFS ---
    function computePlayoffForecast(matches, myTeam) {
        if (!myTeam) {
            return {
                title: 'Selecciona tu pareja',
                text: 'Elige tu pareja en "Mi Torneo" para calcular exactamente qué necesitáis para pasar a Playoffs.',
                tone: 'neutral'
            };
        }
        const myGroupMatch = matches.find(m => m.stage === 'group' && (m.teamA === myTeam || m.teamB === myTeam));
        if (!myGroupMatch) {
            return {
                title: 'Fase Eliminatoria',
                text: 'Tu pareja ya figura en cuadro final o sin partidos de grupo pendientes.',
                tone: 'good'
            };
        }

        const groupMatches = matches.filter(m =>
            m.stage === 'group' &&
            m.category === myGroupMatch.category &&
            m.group === myGroupMatch.group
        );

        const stats = {};
        const ensure = (t) => {
            if (!stats[t]) stats[t] = { team: t, pts: 0, diff: 0, played: 0, pending: 0 };
        };

        groupMatches.forEach(m => {
            ensure(m.teamA);
            ensure(m.teamB);
            if (m.status === 'finished') {
                const a = Number(m.scoreA) || 0;
                const b = Number(m.scoreB) || 0;
                stats[m.teamA].played++;
                stats[m.teamB].played++;
                stats[m.teamA].diff += (a - b);
                stats[m.teamB].diff += (b - a);
                if (a > b) stats[m.teamA].pts += 2;
                else if (b > a) stats[m.teamB].pts += 2;
                else { stats[m.teamA].pts += 1; stats[m.teamB].pts += 1; }
            } else {
                stats[m.teamA].pending++;
                stats[m.teamB].pending++;
            }
        });

        const table = Object.values(stats).sort((a, b) => (b.pts - a.pts) || (b.diff - a.diff));
        const pos = table.findIndex(r => r.team === myTeam) + 1;
        const me = table[pos - 1];
        const second = table[1];
        const third = table[2];

        if (!me) return null;

        if (me.pending === 0) {
            return pos <= 2
                ? { title: `¡Clasificados (${pos}º de grupo)!`, text: `Habéis cerrado fase de grupos con ${me.pts} pts (dif. ${me.diff >= 0 ? '+' : ''}${me.diff}). ¡Nos vemos en Playoffs!`, tone: 'good' }
                : { title: `Fase de grupos completada (${pos}º)`, text: `Finalizasteis con ${me.pts} pts (dif. ${me.diff >= 0 ? '+' : ''}${me.diff}). Revisad posibles mejores terceros.`, tone: 'warn' };
        }

        if (pos <= 2) {
            const gap = third ? (me.pts - third.pts) : 2;
            const maxThird = third ? (third.pts + third.pending * 2) : 0;
            if (me.pts > maxThird) {
                return { title: `¡Matemáticamente en Playoffs (${pos}º)!`, text: `Con ${me.pts} pts ya nadie os puede sacar del Top 2. Ganando el próximo aseguráis ser 1º de grupo.`, tone: 'good' };
            }
            return { title: `En zona de Playoffs (${pos}º · ${me.pts} pts)`, text: `Dependéis de vosotros mismos: os quedan ${me.pending} partido(s). Ganando el siguiente dais un paso decisivo (ventaja actual: +${gap} pts sobre el 3º).`, tone: 'good' };
        }

        const needed = second ? Math.max(2, second.pts - me.pts + 2) : 2;
        const maxPossible = me.pts + me.pending * 2;
        if (second && maxPossible < second.pts) {
            return { title: `Puesto ${pos}º (${me.pts} pts)`, text: `Complicado entrar en Top 2 directo, pero ganar los ${me.pending} partido(s) restantes os ayuda en diferencia de juegos (${me.diff >= 0 ? '+' : ''}${me.diff}).`, tone: 'warn' };
        }
        return { title: `¡Aún con opciones! (${pos}º · ${me.pts} pts)`, text: `Os quedan ${me.pending} partido(s). Necesitáis sumar ${needed} pts y mejorar diferencia de juegos (actual: ${me.diff >= 0 ? '+' : ''}${me.diff}) para alcanzar al 2º.`, tone: 'info' };
    }

    // --- RENDER PRINCIPAL DEL SUITE PRO EN EL HUB ---
    function renderProSuite() {
        const hubTab = document.getElementById('hub-tab');
        const hubContainer = document.getElementById('player-hub-container');
        if (!hubTab || !hubContainer) return;

        const matches = getMatches();
        const myTeam = getMyTeam();

        // 0. Consejo Rápido Inteligente SIEMPRE visible arriba del todo en #hub-tab
        let tipSlot = document.getElementById('sp-pro-tip-slot');
        if (!tipSlot) {
            tipSlot = document.createElement('div');
            tipSlot.id = 'sp-pro-tip-slot';
            tipSlot.className = 'sp-pro-tip-slot';
            hubTab.insertBefore(tipSlot, hubContainer);
        }
        tipSlot.innerHTML = buildPlayerTipHtml(myTeam);

        // Contenedor hermano de #player-hub-container (inmune a innerHTML de app.js)
        let root = document.getElementById('sp-pro-suite');
        if (!root) {
            root = document.createElement('div');
            root.id = 'sp-pro-suite';
            root.className = 'sp-pro-suite';
            hubTab.appendChild(root);
        }

        const nextInfo = getMyTeamNextOrLiveMatch(matches, myTeam);
        const radarCards = buildCourtRadar(matches);
        const forecast = computePlayoffForecast(matches, myTeam);

        // 1. HTML Próximo Partido + Story
        let nextHtml = '';
        if (nextInfo && nextInfo.match) {
            const m = nextInfo.match;
            const rival = m.teamA === myTeam ? m.teamB : m.teamA;
            const isLive = nextInfo.type === 'live';
            const isLast = nextInfo.type === 'last';
            const dt = parseMatchTimeToday(m.time);
            const cdText = isLive ? 'EN JUEGO AHORA' : (isLast ? 'ÚLTIMO PARTIDO' : (dt ? formatCountdown(dt.getTime() - Date.now()) : (m.time || 'Próximamente')));
            const alertKey = `${m.id || m.time}-${m.court}`;
            const isArmed = alertScheduledKey === alertKey;

            nextHtml = `
                <div class="sp-pro-card sp-pro-next ${isLive ? 'is-live' : ''}">
                    <div class="sp-pro-card-top">
                        <span class="sp-pro-kicker"><i class="fas fa-stopwatch"></i> ${isLive ? 'TU PARTIDO EN DIRECTO' : (isLast ? 'TU ÚLTIMO RESULTADO' : 'TU PRÓXIMO PARTIDO')}</span>
                        <span class="sp-pro-countdown" id="sp-pro-countdown" data-time="${m.time || ''}" data-live="${isLive ? '1' : '0'}" data-last="${isLast ? '1' : '0'}">${cdText}</span>
                    </div>
                    <div class="sp-pro-match-title">vs ${rival || 'Por definir'}</div>
                    <div class="sp-pro-match-meta">
                        <span><i class="fas fa-map-pin"></i> ${m.court || 'Pista por asignar'}</span>
                        <span><i class="fas fa-clock"></i> ${m.time || '--:--'}</span>
                        <span><i class="fas fa-layer-group"></i> ${m.category || ''}</span>
                    </div>
                    <div class="sp-pro-actions">
                        ${!isLast ? `<button type="button" class="sp-btn-volt" id="sp-pro-alert-btn"><i class="fas fa-bell"></i> ${isArmed ? 'Aviso activado ✓' : 'Avisarme 10 min antes'}</button>` : ''}
                        <button type="button" class="sp-btn-obsidian" id="sp-pro-story-btn"><i class="fab fa-instagram"></i> Compartir Story</button>
                    </div>
                </div>
            `;
        } else {
            nextHtml = `
                <div class="sp-pro-card sp-pro-next">
                    <div class="sp-pro-card-top">
                        <span class="sp-pro-kicker"><i class="fas fa-bolt"></i> MODO JUGADOR PRO</span>
                    </div>
                    <div class="sp-pro-match-title">Activa tu pareja para ver tu cuenta atrás y compartir Stories</div>
                    <div class="sp-pro-actions">
                        <button type="button" class="sp-btn-volt" onclick="typeof openQuickPlayerSearch === 'function' && openQuickPlayerSearch()"><i class="fas fa-search"></i> Buscar mi pareja</button>
                    </div>
                </div>
            `;
        }

        // 2. HTML Calculadora Playoffs
        const forecastHtml = forecast ? `
            <div class="sp-pro-card sp-pro-forecast tone-${forecast.tone}">
                <div class="sp-pro-card-top">
                    <span class="sp-pro-kicker"><i class="fas fa-calculator"></i> CALCULADORA PLAYOFFS</span>
                </div>
                <div class="sp-pro-forecast-title">${forecast.title}</div>
                <p class="sp-pro-forecast-text">${forecast.text}</p>
            </div>
        ` : '';

        // 3. HTML Radar Pistas Ahora
        const radarHtml = `
            <div class="sp-pro-card sp-pro-radar">
                <div class="sp-pro-card-top">
                    <span class="sp-pro-kicker"><i class="fas fa-broadcast-tower"></i> RADAR · PISTAS AHORA</span>
                    <span class="sp-pro-badge-count">${radarCards.length} pistas</span>
                </div>
                <div class="sp-radar-grid">
                    ${radarCards.length ? radarCards.map(c => `
                        <div class="sp-radar-item ${c.live ? 'is-live' : ''}">
                            <div class="sp-radar-court">
                                <strong>${c.court}</strong>
                                ${c.live ? '<span class="sp-live-dot">EN JUEGO</span>' : `<span class="sp-next-dot">${c.next?.time || ''}</span>`}
                            </div>
                            <div class="sp-radar-now">
                                ${c.live ? `${c.live.teamA} <b>${c.live.scoreA ?? 0}-${c.live.scoreB ?? 0}</b> ${c.live.teamB}` : `${c.next.teamA} vs ${c.next.teamB}`}
                            </div>
                            ${c.live && c.next ? `<div class="sp-radar-next">A continuación (${c.next.time || ''}): ${c.next.teamA} vs ${c.next.teamB}</div>` : ''}
                        </div>
                    `).join('') : '<div class="sp-radar-empty">No hay pistas activas en este momento.</div>'}
                </div>
            </div>
        `;

        // 4. HTML Club & Servicios
        const clubHtml = `
            <div class="sp-pro-card sp-pro-club">
                <div class="sp-pro-card-top">
                    <span class="sp-pro-kicker"><i class="fas fa-concierge-bell"></i> CLUB &amp; SERVICIOS</span>
                </div>
                <div class="sp-club-grid">
                    <a class="sp-club-btn" href="${CLUB_CONFIG.mapsUrl}" target="_blank" rel="noopener">
                        <i class="fas fa-map-marked-alt"></i><span>Cómo llegar</span>
                    </a>
                    <button type="button" class="sp-club-btn" id="sp-copy-wifi-btn">
                        <i class="fas fa-wifi"></i><span>Wi-Fi Club</span>
                    </button>
                    <a class="sp-club-btn" href="${CLUB_CONFIG.whatsappUrl}" target="_blank" rel="noopener">
                        <i class="fab fa-whatsapp"></i><span>Organización</span>
                    </a>
                    <button type="button" class="sp-club-btn" onclick="typeof switchDashboardTab === 'function' && switchDashboardTab('rules')">
                        <i class="fas fa-book-open"></i><span>Normativa</span>
                    </button>
                </div>
            </div>
        `;

        root.innerHTML = `
            <div class="sp-pro-grid-top">
                ${nextHtml}
                ${forecastHtml}
            </div>
            ${radarHtml}
            ${clubHtml}
        `;

        // Wire tip events
        const tipCloseBtn = document.getElementById('sp-tip-close-btn');
        if (tipCloseBtn) {
            tipCloseBtn.onclick = () => {
                localStorage.setItem('sp_pro_tip_dismissed', '1');
                const el = document.getElementById('sp-pro-tip');
                if (el) el.remove();
            };
        }
        const tipNextBtn = document.getElementById('sp-tip-next-btn');
        if (tipNextBtn) {
            tipNextBtn.onclick = () => {
                currentTipIndex = (currentTipIndex + 1) % PLAYER_TIPS.length;
                renderProSuite();
            };
        }

        // Wire events
        const alertBtn = document.getElementById('sp-pro-alert-btn');
        if (alertBtn && nextInfo && nextInfo.match) {
            alertBtn.onclick = () => scheduleTenMinAlert(nextInfo.match);
        }
        const storyBtn = document.getElementById('sp-pro-story-btn');
        if (storyBtn && nextInfo && nextInfo.match) {
            storyBtn.onclick = () => openStoryShareModal(nextInfo.match);
        }
        const wifiBtn = document.getElementById('sp-copy-wifi-btn');
        if (wifiBtn) {
            wifiBtn.onclick = () => {
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(CLUB_CONFIG.wifiPass).catch(() => {});
                }
                showProToast(`📶 Red: ${CLUB_CONFIG.wifiName} · Clave copiada: ${CLUB_CONFIG.wifiPass}`);
            };
        }

        startCountdownTick();
    }

    function startCountdownTick() {
        clearInterval(countdownTimer);
        countdownTimer = setInterval(() => {
            const el = document.getElementById('sp-pro-countdown');
            if (!el || el.dataset.live === '1' || el.dataset.last === '1') return;
            const dt = parseMatchTimeToday(el.dataset.time);
            if (!dt) return;
            el.textContent = formatCountdown(dt.getTime() - Date.now());
        }, 1000);
    }

    // Hook no invasivo + MutationObserver sobre #player-hub-container
    function hookIntoApp() {
        if (typeof window.renderPlayerHub === 'function' && !window.renderPlayerHub._proWrapped) {
            const orig = window.renderPlayerHub;
            window.renderPlayerHub = function () {
                const res = orig.apply(this, arguments);
                try { renderProSuite(); } catch (e) { console.warn('ProSuite render:', e); }
                return res;
            };
            window.renderPlayerHub._proWrapped = true;
        }
        const hubContainer = document.getElementById('player-hub-container');
        if (hubContainer && !hubContainer._proObserved) {
            let t = null;
            const obs = new MutationObserver(() => {
                clearTimeout(t);
                t = setTimeout(() => { try { renderProSuite(); } catch (_) {} }, 120);
            });
            obs.observe(hubContainer, { childList: true });
            hubContainer._proObserved = true;
        }
        renderProSuite();
    }

    window.spProFeatures = {
        render: renderProSuite,
        openStoryShareModal
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(hookIntoApp, 350));
    } else {
        setTimeout(hookIntoApp, 350);
    }
})();
