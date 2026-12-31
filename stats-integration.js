// ============================================
// STATS TAB INTEGRATION - SOMOSPADEL DATA LAB v2.0
// ============================================

let activeStatsCat = null;
let statsCache = {
    data: null,
    elo: null,
    monteCarlo: null,
    timestamp: null,
    ttl: 25000 // 25 segundos
};
let chartInstances = {}; // Store chart instances for cleanup

function syncStatsCategoryToTeam(category, force = false) {
    if (!category) return;
    if (force || !activeStatsCat) {
        activeStatsCat = category;
    }
}
window.syncStatsCategoryToTeam = syncStatsCategoryToTeam;

function escStats(s) {
    return typeof safeHtml === 'function' ? safeHtml(s) : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/**
 * Inicializa la pestaña de estadísticas
 */
function initStats() {
    if (!tournamentData) {
        console.error('❌ tournamentData is MISSING');
        return;
    }

    const favMeta = typeof window.getFavoriteTeamMeta === 'function' ? window.getFavoriteTeamMeta() : null;
    if (!activeStatsCat) {
        if (favMeta && favMeta.category) {
            activeStatsCat = favMeta.category;
        } else if (tournamentData.categories && tournamentData.categories.length > 0) {
            activeStatsCat = tournamentData.categories[0];
        }
    }

    // Render category tabs for stats
    if (typeof renderCategoryTabs === 'function') {
        renderCategoryTabs('stats-categories', activeStatsCat, (cat) => {
            activeStatsCat = cat;
            renderStatsCharts();
        });
    }

    // Initial render
    renderStatsCharts();
}

/**
 * Obtiene estadísticas, Elo y Monte Carlo con caché
 */
function getCachedAnalyticsBundle() {
    const now = Date.now();
    if (statsCache.data && (now - statsCache.timestamp) < statsCache.ttl) {
        return statsCache;
    }

    const teamStats = calculateTeamStats(tournamentData);
    let elo = {};
    let monteCarlo = {};

    try {
        if (typeof calculateEloRatings === 'function') {
            elo = calculateEloRatings(teamStats);
        }
    } catch (e) {
        console.warn('⚠️ Elo calc error:', e);
    }

    try {
        if (typeof simulatePlayoffProbabilities === 'function') {
            // 250 iteraciones: equilibrio perfecto entre precisión estadística y velocidad en móvil
            monteCarlo = simulatePlayoffProbabilities(tournamentData, elo, 250);
        }
    } catch (e) {
        console.warn('⚠️ Monte Carlo error:', e);
    }

    statsCache = {
        data: teamStats,
        elo,
        monteCarlo,
        timestamp: now,
        ttl: 25000
    };
    return statsCache;
}

function getCachedStats() {
    return getCachedAnalyticsBundle().data;
}

/**
 * Renderiza todo el Somospadel Data Lab
 */
function renderStatsCharts() {
    const bundle = getCachedAnalyticsBundle();
    const teamStats = bundle.data || [];
    const eloMap = bundle.elo || {};
    const mcMap = bundle.monteCarlo || {};

    const filteredStats = activeStatsCat
        ? teamStats.filter(t => t.category === activeStatsCat)
        : teamStats;

    // 1. Spotlight de Tu Pareja en 1ª Plana (evolucionado)
    renderMyTeamStatsSpotlight(teamStats, eloMap, mcMap);

    // 1.5. Premios en Vivo: Pareja MVP y Pareja Revelación
    renderMvpAndRevelationBanner(teamStats);

    // 2. KPIs Ejecutivos
    updateKPIs(filteredStats);

    // 3. Hall of Fame & Récords en Vivo
    renderRecordsHallOfFame(teamStats);

    // 4. Simulador Cara a Cara IA + Radar 6D
    initAndRenderHeadToHead(filteredStats, eloMap);

    // 5. Power Ranking Big Data + Monte Carlo
    renderPowerRankingTable(filteredStats, eloMap, mcMap);

    // 6. Termómetro de Grupos ("Grupo de la Muerte")
    renderGroupIntensityPanel(teamStats);

    // 7. Gráficos clásicos + Pistas + Oráculo
    renderTopTeamsChart(filteredStats);
    renderDistributionChart();
    renderGameDiffChart(filteredStats);
    renderTimePerformanceChart(filteredStats.length > 0 ? filteredStats : teamStats);
    renderTimelineChart();
    renderCourtsChart();
    renderPredictionsPanel(filteredStats);
}

/**
 * Calcula en vivo la Pareja MVP y la Pareja Revelación del torneo
 */
function computeMvpAndRevelation(allTeamStats) {
    const active = (allTeamStats || []).filter(t => (t.played || 0) > 0);
    if (active.length === 0) return { mvp: null, revelation: null };

    // Pareja MVP: mayor Power Index, desempatando por victorias, winRate y diferencia de juegos
    const sortedMvp = [...active].sort((a, b) =>
        (b.powerIndex - a.powerIndex) ||
        (b.won - a.won) ||
        (b.winRate - a.winRate) ||
        (b.gameDiff - a.gameDiff) ||
        (b.gamesFor - a.gamesFor)
    );
    const mvp = sortedMvp[0] || null;

    // Pareja Revelación: distinta a la MVP, premiando alto rendimiento frente a rivales duros (SOS),
    // diferencial de juegos positivo y eficiencia anotadora
    const candidatesRev = active.filter(t => !mvp || t.team !== mvp.team);
    const sortedRev = [...candidatesRev].sort((a, b) => {
        const scoreA = (a.won * 28) + (a.gameDiff * 3.5) + ((a.sos || 50) * 0.6) + (a.winRate * 0.25);
        const scoreB = (b.won * 28) + (b.gameDiff * 3.5) + ((b.sos || 50) * 0.6) + (b.winRate * 0.25);
        return (scoreB - scoreA) || (b.gameDiff - a.gameDiff) || (b.gamesFor - a.gamesFor);
    });
    const revelation = sortedRev[0] || null;

    return { mvp, revelation };
}
window.computeMvpAndRevelation = computeMvpAndRevelation;

/**
 * Renderiza el banner de Pareja MVP y Pareja Revelación en Estadísticas
 */
function renderMvpAndRevelationBanner(allTeamStats) {
    const statsSection = document.getElementById('stats-tab');
    if (!statsSection) return;

    if (!document.getElementById('mvp-revelation-styles')) {
        const st = document.createElement('style');
        st.id = 'mvp-revelation-styles';
        st.textContent = `
            .mvp-rev-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                gap: 14px;
                margin: 0 0 18px 0;
            }
            .mvp-rev-card {
                position: relative;
                border-radius: 16px;
                padding: 16px 18px;
                background: linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(30, 41, 59, 0.92));
                border: 1px solid rgba(163, 230, 53, 0.35);
                box-shadow: 0 10px 26px rgba(0, 0, 0, 0.25);
                overflow: hidden;
            }
            .mvp-rev-card.is-rev {
                border-color: rgba(56, 189, 248, 0.45);
            }
            .mvp-rev-pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-size: 0.72rem;
                font-weight: 900;
                letter-spacing: 0.06em;
                text-transform: uppercase;
                padding: 4px 10px;
                border-radius: 99px;
                background: rgba(163, 230, 53, 0.16);
                color: #bef264;
                border: 1px solid rgba(163, 230, 53, 0.4);
                margin-bottom: 10px;
            }
            .mvp-rev-card.is-rev .mvp-rev-pill {
                background: rgba(56, 189, 248, 0.16);
                color: #7dd3fc;
                border-color: rgba(56, 189, 248, 0.4);
            }
            .mvp-rev-team {
                font-size: 1.15rem;
                font-weight: 900;
                color: #ffffff;
                line-height: 1.2;
                margin-bottom: 4px;
            }
            .mvp-rev-meta {
                font-size: 0.8rem;
                color: #94a3b8;
                font-weight: 600;
                margin-bottom: 12px;
            }
            .mvp-rev-metrics {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
            }
            .mvp-rev-metric {
                background: rgba(255, 255, 255, 0.06);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 10px;
                padding: 6px 10px;
                font-size: 0.78rem;
                color: #e2e8f0;
                font-weight: 700;
            }
            .mvp-rev-metric strong {
                color: #bef264;
                font-weight: 900;
            }
            .mvp-rev-card.is-rev .mvp-rev-metric strong {
                color: #7dd3fc;
            }
        `;
        document.head.appendChild(st);
    }

    let box = document.getElementById('mvp-revelation-banner');
    if (!box) {
        box = document.createElement('div');
        box.id = 'mvp-revelation-banner';
        box.className = 'mvp-rev-grid';
        const kpiContainer = statsSection.querySelector('.kpi-cards-container');
        if (kpiContainer) {
            statsSection.insertBefore(box, kpiContainer);
        } else {
            statsSection.appendChild(box);
        }
    }

    const { mvp, revelation } = computeMvpAndRevelation(allTeamStats);

    const mvpHtml = mvp ? `
        <div class="mvp-rev-card is-mvp">
            <div class="mvp-rev-pill">🔥 PAREJA MVP DEL TORNEO · EN VIVO</div>
            <div class="mvp-rev-team">${escStats(mvp.team)}</div>
            <div class="mvp-rev-meta">${escStats(mvp.category || 'Open')}${mvp.group ? ' · Grupo ' + escStats(mvp.group) : ''}</div>
            <div class="mvp-rev-metrics">
                <div class="mvp-rev-metric">Power: <strong>${mvp.powerIndex || 0}</strong></div>
                <div class="mvp-rev-metric">Victorias: <strong>${mvp.won}/${mvp.played}</strong></div>
                <div class="mvp-rev-metric">Dif. Juegos: <strong>${mvp.gameDiff >= 0 ? '+' : ''}${mvp.gameDiff}</strong></div>
            </div>
        </div>
    ` : `
        <div class="mvp-rev-card is-mvp">
            <div class="mvp-rev-pill">🔥 PAREJA MVP DEL TORNEO</div>
            <div class="mvp-rev-team">Por decidir...</div>
            <div class="mvp-rev-meta">Se actualizará automáticamente con los primeros resultados.</div>
        </div>
    `;

    const revHtml = revelation ? `
        <div class="mvp-rev-card is-rev">
            <div class="mvp-rev-pill">⚡ PAREJA REVELACIÓN · EN VIVO</div>
            <div class="mvp-rev-team">${escStats(revelation.team)}</div>
            <div class="mvp-rev-meta">${escStats(revelation.category || 'Open')}${revelation.group ? ' · Grupo ' + escStats(revelation.group) : ''}</div>
            <div class="mvp-rev-metrics">
                <div class="mvp-rev-metric">Victorias: <strong>${revelation.won}/${revelation.played}</strong></div>
                <div class="mvp-rev-metric">Dif. Juegos: <strong>${revelation.gameDiff >= 0 ? '+' : ''}${revelation.gameDiff}</strong></div>
                <div class="mvp-rev-metric">Juegos a favor: <strong>${revelation.gamesFor || 0}</strong></div>
            </div>
        </div>
    ` : `
        <div class="mvp-rev-card is-rev">
            <div class="mvp-rev-pill">⚡ PAREJA REVELACIÓN</div>
            <div class="mvp-rev-team">Por decidir...</div>
            <div class="mvp-rev-meta">Se actualizará automáticamente conforme avancen los partidos.</div>
        </div>
    `;

    box.innerHTML = mvpHtml + revHtml;
}

/**
 * Spotlight Evolucionado de Tu Pareja en 1ª Plana
 */
function renderMyTeamStatsSpotlight(allTeamStats, eloMap, mcMap) {
    const statsSection = document.getElementById('stats-tab');
    if (!statsSection) return;

    let box = document.getElementById('my-team-stats-spotlight');
    if (!box) {
        box = document.createElement('div');
        box.id = 'my-team-stats-spotlight';
        const kpiContainer = statsSection.querySelector('.kpi-cards-container');
        if (kpiContainer) {
            statsSection.insertBefore(box, kpiContainer);
        } else {
            statsSection.appendChild(box);
        }
    }

    const favMeta = typeof window.getFavoriteTeamMeta === 'function' ? window.getFavoriteTeamMeta() : null;
    if (!favMeta) {
        box.innerHTML = '';
        box.style.display = 'none';
        return;
    }

    const myStat = (allTeamStats || []).find(t => t.team === favMeta.name);
    const sameCatStats = (allTeamStats || [])
        .filter(t => t.category === favMeta.category)
        .sort((a, b) => (b.powerIndex - a.powerIndex) || (b.won - a.won) || (b.gameDiff - a.gameDiff));
    const catRank = sameCatStats.findIndex(t => t.team === favMeta.name) + 1;

    const eloVal = eloMap && eloMap[favMeta.name] ? Math.round(eloMap[favMeta.name]) : 1500;
    const qualProb = mcMap && mcMap[favMeta.name] ? mcMap[favMeta.name].qualificationProbability : null;

    const played = myStat ? myStat.played : 0;
    const won = myStat ? myStat.won : 0;
    const winRate = myStat ? myStat.winRate : 0;
    const diff = myStat ? myStat.gameDiff : 0;
    const power = myStat ? myStat.powerIndex : 0;
    const sos = myStat ? myStat.sos : 50;
    const arch = myStat && myStat.archetype ? myStat.archetype : { label: 'Por Debutar', icon: 'fa-hourglass-half', color: '#94a3b8', desc: 'Aún sin partidos' };

    box.style.display = 'block';
    box.className = 'my-stats-spotlight-card';
    box.innerHTML = `
        <div class="mSSC-header">
            <div>
                <span class="mSSC-badge"><i class="fas fa-star"></i> TU INFORME BIG DATA EN 1ª PLANA</span>
                <h3 class="mSSC-name">
                    ${escStats(favMeta.name)}
                    <span class="mSSC-cat">${escStats(favMeta.category)} · Grupo ${escStats(favMeta.group)}</span>
                </h3>
                <div class="mSSC-dna-row">
                    <span class="dna-pill" style="--dna-color:${arch.color};">
                        <i class="fas ${arch.icon}"></i> DNA: ${escStats(arch.label)}
                    </span>
                    <span class="mSSC-dna-desc">${escStats(arch.desc)}</span>
                </div>
            </div>
            <div class="mSSC-actions">
                ${activeStatsCat !== favMeta.category ? `
                    <button type="button" class="mfj-btn" onclick="activeStatsCat='${escStats(favMeta.category)}'; initStats();">
                        Mi Categoría <i class="fas fa-filter"></i>
                    </button>
                ` : ''}
                <button type="button" class="mfj-btn mfj-btn-accent" onclick="focusMyTeamInH2H('${escStats(favMeta.name)}')">
                    Compararme <i class="fas fa-crosshairs"></i>
                </button>
            </div>
        </div>
        <div class="mSSC-grid">
            <div class="mSSC-kpi">
                <strong>${power > 0 ? power : '–'}</strong>
                <span>Power Index</span>
            </div>
            <div class="mSSC-kpi">
                <strong>${catRank > 0 ? `#${catRank}` : '–'}</strong>
                <span>Power Rank</span>
            </div>
            <div class="mSSC-kpi">
                <strong>${won}/${played} (${winRate}%)</strong>
                <span>Victorias</span>
            </div>
            <div class="mSSC-kpi">
                <strong style="color:${diff >= 0 ? '#16a34a' : '#dc2626'};">${diff > 0 ? '+' + diff : diff}</strong>
                <span>Balance Juegos</span>
            </div>
            <div class="mSSC-kpi">
                <strong>${eloVal}</strong>
                <span>Elo IA</span>
            </div>
            <div class="mSSC-kpi">
                <strong>${qualProb !== null ? qualProb + '%' : '–'}</strong>
                <span>Prob. Clasificar</span>
            </div>
            <div class="mSSC-kpi">
                <strong>${played > 0 ? sos + '%' : '–'}</strong>
                <span>Dificultad Rival (SoS)</span>
            </div>
        </div>
    `;
}

function focusMyTeamInH2H(teamName) {
    const selA = document.getElementById('h2h-select-a');
    const card = document.querySelector('.datalab-h2h-card');
    if (selA && Array.from(selA.options).some(o => o.value === teamName)) {
        selA.value = teamName;
        selA.dispatchEvent(new Event('change'));
    }
    if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}
window.focusMyTeamInH2H = focusMyTeamInH2H;

/**
 * Actualiza los KPIs ejecutivos
 */
function updateKPIs(teamStats) {
    const kpis = getTournamentKPIs(tournamentData, teamStats, activeStatsCat);

    const totalMatchesEl = document.getElementById('kpi-total-matches');
    const completionRateEl = document.getElementById('kpi-completion-rate');
    const avgGamesEl = document.getElementById('kpi-avg-games');
    const closeRateEl = document.getElementById('kpi-close-rate');
    const topTeamEl = document.getElementById('kpi-top-team');

    if (totalMatchesEl) totalMatchesEl.textContent = kpis.totalMatches;
    if (completionRateEl) completionRateEl.textContent = kpis.completionRate + '%';
    if (avgGamesEl) avgGamesEl.textContent = kpis.avgGamesPerMatch;
    if (closeRateEl) closeRateEl.textContent = kpis.closeMatchesRate + '%';
    if (topTeamEl) {
        const shortName = kpis.topTeam.length > 20
            ? kpis.topTeam.substring(0, 18) + '...'
            : kpis.topTeam;
        topTeamEl.textContent = shortName;
        topTeamEl.title = `${kpis.topTeam} (Power Index: ${kpis.topTeamPower})`;
    }
}

/**
 * MÓDULO 1: Hall of Fame & Récords en Vivo
 */
function renderRecordsHallOfFame(allTeamStats) {
    const container = document.getElementById('datalab-records-grid');
    if (!container) return;

    const rec = getTournamentRecords(tournamentData, allTeamStats, activeStatsCat);

    const cards = [
        {
            icon: 'fa-meteor',
            color: '#ef4444',
            title: 'ATAQUE LETAL',
            value: rec.bestAttack ? `${rec.bestAttack.avgGamesFor} j/p` : '–',
            team: rec.bestAttack ? rec.bestAttack.team : 'Esperando resultados',
            sub: rec.bestAttack ? `${rec.bestAttack.gamesFor} juegos a favor en ${rec.bestAttack.played} part.` : 'Se activa al primer partido'
        },
        {
            icon: 'fa-shield-halved',
            color: '#3b82f6',
            title: 'LA MURALLA',
            value: rec.bestDefense ? `${rec.bestDefense.avgGamesAgainst} j/p` : '–',
            team: rec.bestDefense ? rec.bestDefense.team : 'Esperando resultados',
            sub: rec.bestDefense ? `Solo ${rec.bestDefense.gamesAgainst} juegos encajados` : 'Menos juegos recibidos'
        },
        {
            icon: 'fa-snowflake',
            color: '#06b6d4',
            title: 'REYES DEL CLUTCH',
            value: rec.bestClutch ? `${rec.bestClutch.clutchRate}%` : '–',
            team: rec.bestClutch ? rec.bestClutch.team : 'Sin finales apretados',
            sub: rec.bestClutch ? `${rec.bestClutch.clutchWon}/${rec.bestClutch.clutchPlayed} ganados (dif ≤ 2)` : 'Partidos decididos por ≤ 2 juegos'
        },
        {
            icon: 'fa-fire',
            color: '#f97316',
            title: 'MAYOR RACHA',
            value: rec.bestStreak && rec.bestStreak.bestWinStreak > 0 ? `${rec.bestStreak.bestWinStreak} V` : '–',
            team: rec.bestStreak && rec.bestStreak.bestWinStreak > 0 ? rec.bestStreak.team : 'Sin rachas aún',
            sub: rec.bestStreak && rec.bestStreak.bestWinStreak > 0 ? 'Victorias consecutivas' : 'Máxima racha ganadora'
        },
        {
            icon: 'fa-bolt',
            color: '#eab308',
            title: 'MAYOR PALIZA',
            value: rec.biggestBlowout ? rec.biggestBlowout.score : '–',
            team: rec.biggestBlowout ? rec.biggestBlowout.winner : 'Esperando resultados',
            sub: rec.biggestBlowout ? `vs ${rec.biggestBlowout.loser} (+${rec.biggestBlowout.diff})` : 'Mayor diferencia en un partido'
        },
        {
            icon: 'fa-burst',
            color: '#a855f7',
            title: 'PARTIDO MÁS ÉPICO',
            value: rec.mostEpicMatch ? rec.mostEpicMatch.score : '–',
            team: rec.mostEpicMatch ? `${rec.mostEpicMatch.teamA}` : 'Esperando resultados',
            sub: rec.mostEpicMatch ? `vs ${rec.mostEpicMatch.teamB} (${rec.mostEpicMatch.total} juegos)` : 'Máxima tensión y volumen'
        }
    ];

    container.innerHTML = cards.map(c => `
        <div class="datalab-record-card" style="--rec-color:${c.color};">
            <div class="rec-top">
                <span class="rec-icon"><i class="fas ${c.icon}"></i></span>
                <span class="rec-title">${c.title}</span>
            </div>
            <div class="rec-value">${escStats(c.value)}</div>
            <div class="rec-team" title="${escStats(c.team)}">${escStats(c.team)}</div>
            <div class="rec-sub" title="${escStats(c.sub)}">${escStats(c.sub)}</div>
        </div>
    `).join('');
}

/**
 * MÓDULO 2: Simulador Cara a Cara IA + Radar 6D
 */
function initAndRenderHeadToHead(filteredStats, eloMap) {
    const selA = document.getElementById('h2h-select-a');
    const selB = document.getElementById('h2h-select-b');
    const panel = document.getElementById('h2h-comparison-panel');
    if (!selA || !selB || !panel) return;

    if (!filteredStats || filteredStats.length < 2) {
        panel.innerHTML = '<div class="no-data">Se necesitan al menos 2 parejas en esta categoría para el Cara a Cara IA.</div>';
        return;
    }

    const sorted = [...filteredStats].sort((a, b) => (b.powerIndex - a.powerIndex) || a.team.localeCompare(b.team));
    const prevA = selA.value;
    const prevB = selB.value;

    const optionsHtml = sorted.map(t => `<option value="${escStats(t.team)}">${escStats(t.team)} (G.${escStats(t.group)})</option>`).join('');
    selA.innerHTML = optionsHtml;
    selB.innerHTML = optionsHtml;

    const favTeam = localStorage.getItem('somospadel_my_team') || '';
    const hasFav = sorted.some(t => t.team === favTeam);

    if (prevA && sorted.some(t => t.team === prevA)) {
        selA.value = prevA;
    } else if (hasFav) {
        selA.value = favTeam;
    } else {
        selA.value = sorted[0].team;
    }

    if (prevB && sorted.some(t => t.team === prevB) && prevB !== selA.value) {
        selB.value = prevB;
    } else {
        const second = sorted.find(t => t.team !== selA.value) || sorted[1];
        selB.value = second.team;
    }

    const updateH2H = () => {
        const teamA = sorted.find(t => t.team === selA.value) || sorted[0];
        const teamB = sorted.find(t => t.team === selB.value) || sorted[1];
        renderHeadToHeadView(teamA, teamB, eloMap);
    };

    selA.onchange = updateH2H;
    selB.onchange = updateH2H;
    updateH2H();
}

function renderHeadToHeadView(teamA, teamB, eloMap) {
    const panel = document.getElementById('h2h-comparison-panel');
    const canvas = document.getElementById('chart-h2h-radar');
    if (!panel || !teamA || !teamB) return;

    // Radar 6D Chart
    if (canvas && typeof Chart !== 'undefined') {
        const ctx = canvas.getContext('2d');
        if (chartInstances.h2hRadar) chartInstances.h2hRadar.destroy();

        chartInstances.h2hRadar = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Ataque', 'Muralla', 'Clutch', 'Dominio', 'Consistencia', 'Momentum'],
                datasets: [
                    {
                        label: teamA.team,
                        data: [
                            teamA.radar.attack, teamA.radar.defense, teamA.radar.clutch,
                            teamA.radar.dominance, teamA.radar.consistency, teamA.radar.momentum
                        ],
                        backgroundColor: 'rgba(132, 204, 22, 0.28)',
                        borderColor: '#65a30d',
                        pointBackgroundColor: '#65a30d',
                        borderWidth: 2.5
                    },
                    {
                        label: teamB.team,
                        data: [
                            teamB.radar.attack, teamB.radar.defense, teamB.radar.clutch,
                            teamB.radar.dominance, teamB.radar.consistency, teamB.radar.momentum
                        ],
                        backgroundColor: 'rgba(59, 130, 246, 0.22)',
                        borderColor: '#2563eb',
                        pointBackgroundColor: '#2563eb',
                        borderWidth: 2.5
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        min: 0,
                        max: 100,
                        ticks: { display: false, stepSize: 25 },
                        pointLabels: { color: '#1e293b', font: { size: 11, weight: '700' } },
                        grid: { color: 'rgba(15, 23, 42, 0.1)' },
                        angleLines: { color: 'rgba(15, 23, 42, 0.1)' }
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#0f172a', font: { size: 11, weight: '600' }, boxWidth: 12 }
                    }
                }
            }
        });
    }

    // Predicción IA
    let probA = 50, probB = 50, expA = 4, expB = 4;
    if (typeof predictMatchOutcome === 'function') {
        const pred = predictMatchOutcome(teamA.team, teamB.team, eloMap || {});
        probA = parseFloat(pred.teamA.winProbability);
        probB = parseFloat(pred.teamB.winProbability);
        expA = pred.teamA.expectedScore;
        expB = pred.teamB.expectedScore;
    }

    const h2h = getHeadToHeadHistory(teamA.team, teamB.team, tournamentData);
    const eloA = Math.round((eloMap && eloMap[teamA.team]) || 1500);
    const eloB = Math.round((eloMap && eloMap[teamB.team]) || 1500);

    const rows = [
        { label: 'Power Index', a: teamA.powerIndex, b: teamB.powerIndex, higherBetter: true },
        { label: 'Rating Elo IA', a: eloA, b: eloB, higherBetter: true },
        { label: 'Juegos a Favor / Part.', a: teamA.avgGamesFor, b: teamB.avgGamesFor, higherBetter: true },
        { label: 'Juegos en Contra / Part.', a: teamA.avgGamesAgainst, b: teamB.avgGamesAgainst, higherBetter: false },
        { label: 'Clutch (% finales ≤2)', a: teamA.clutchRate !== null ? teamA.clutchRate + '%' : '–', b: teamB.clutchRate !== null ? teamB.clutchRate + '%' : '–', rawA: teamA.clutchRate ?? -1, rawB: teamB.clutchRate ?? -1, higherBetter: true },
        { label: 'Dificultad Rival (SoS)', a: teamA.sos + '%', b: teamB.sos + '%', rawA: teamA.sos, rawB: teamB.sos, higherBetter: true }
    ];

    panel.innerHTML = `
        <div class="h2h-prob-box">
            <div class="h2h-prob-labels">
                <span class="h2h-p-a"><strong>${probA.toFixed(1)}%</strong> ${escStats(teamA.team)}</span>
                <span class="h2h-p-b">${escStats(teamB.team)} <strong>${probB.toFixed(1)}%</strong></span>
            </div>
            <div class="h2h-prob-bar">
                <div class="h2h-prob-fill-a" style="width:${probA}%"></div>
                <div class="h2h-prob-fill-b" style="width:${probB}%"></div>
            </div>
            <div class="h2h-expected-score">
                <span><i class="fas fa-robot"></i> Marcador proyectado IA: <strong>${expA} - ${expB}</strong></span>
                <span>${h2h.played > 0 ? `Historial directo: <strong>${h2h.winsA}-${h2h.winsB}</strong>` : 'Sin enfrentamientos previos'}</span>
            </div>
        </div>

        <div class="h2h-metrics-list">
            ${rows.map(r => {
                const vA = r.rawA !== undefined ? r.rawA : parseFloat(r.a);
                const vB = r.rawB !== undefined ? r.rawB : parseFloat(r.b);
                const winA = !isNaN(vA) && !isNaN(vB) && vA !== vB && (r.higherBetter ? vA > vB : vA < vB);
                const winB = !isNaN(vA) && !isNaN(vB) && vA !== vB && (r.higherBetter ? vB > vA : vB < vA);
                return `
                    <div class="h2h-metric-row">
                        <span class="h2h-val-a ${winA ? 'h2h-win' : ''}">${escStats(r.a)}</span>
                        <span class="h2h-metric-label">${r.label}</span>
                        <span class="h2h-val-b ${winB ? 'h2h-win' : ''}">${escStats(r.b)}</span>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

/**
 * MÓDULO 3: Power Ranking Big Data + Monte Carlo
 */
function renderPowerRankingTable(filteredStats, eloMap, mcMap) {
    const tbody = document.getElementById('datalab-power-ranking-body');
    if (!tbody) return;

    if (!filteredStats || filteredStats.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-data">No hay parejas registradas en esta categoría.</td></tr>';
        return;
    }

    const favTeam = localStorage.getItem('somospadel_my_team') || '';
    const ranked = [...filteredStats].sort((a, b) =>
        (b.powerIndex - a.powerIndex) || (b.won - a.won) || (b.gameDiff - a.gameDiff)
    );

    tbody.innerHTML = ranked.map((t, idx) => {
        const isFav = favTeam && t.team === favTeam;
        const elo = Math.round((eloMap && eloMap[t.team]) || 1500);
        const qualProb = mcMap && mcMap[t.team] ? parseFloat(mcMap[t.team].qualificationProbability) : null;
        const arch = t.archetype || { label: '–', icon: 'fa-circle', color: '#94a3b8' };

        const formBadges = t.recentForm && t.recentForm.length > 0
            ? t.recentForm.map(f => `<span class="form-dot form-${f}">${f}</span>`).join('')
            : '<span class="form-empty">–</span>';

        const qualClass = qualProb === null ? '' : (qualProb >= 70 ? 'qual-high' : (qualProb >= 35 ? 'qual-mid' : 'qual-low'));

        return `
            <tr class="${isFav ? 'is-fav-row' : ''}">
                <td class="rank-cell"><strong>#${idx + 1}</strong></td>
                <td class="team-cell">
                    <div class="pr-team-name">${isFav ? '⭐ ' : ''}${escStats(t.team)}</div>
                    <div class="pr-team-meta">
                        <span class="dna-mini" style="--dna-color:${arch.color};"><i class="fas ${arch.icon}"></i> ${escStats(arch.label)}</span>
                        <span class="pr-group">G.${escStats(t.group)}</span>
                    </div>
                </td>
                <td>
                    <div class="power-badge">${t.played > 0 ? t.powerIndex : '–'}</div>
                </td>
                <td><strong>${elo}</strong></td>
                <td>${t.won}-${t.lost}</td>
                <td><div class="form-strip">${formBadges}</div></td>
                <td>${t.clutchRate !== null ? `${t.clutchRate}%` : '–'}</td>
                <td>${t.played > 0 ? `${t.sos}%` : '–'}</td>
                <td>
                    ${qualProb !== null
                        ? `<span class="qual-pill ${qualClass}">${qualProb.toFixed(0)}%</span>`
                        : '–'}
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * MÓDULO 4: Termómetro de Grupos ("Grupo de la Muerte")
 */
function renderGroupIntensityPanel(allTeamStats) {
    const container = document.getElementById('datalab-groups-intensity');
    if (!container) return;

    const groups = getGroupCompetitiveness(tournamentData, allTeamStats, activeStatsCat);
    if (!groups || groups.length === 0) {
        container.innerHTML = '<div class="no-data">Sin datos de grupos disponibles.</div>';
        return;
    }

    container.innerHTML = groups.map((g, idx) => {
        const isDeath = idx === 0 && g.finished > 0;
        const barColor = g.intensity >= 75 ? '#ef4444' : (g.intensity >= 50 ? '#f59e0b' : '#22c55e');
        return `
            <div class="group-intensity-item ${isDeath ? 'is-death-group' : ''}">
                <div class="gi-top">
                    <span class="gi-name">
                        ${isDeath ? '💀 ' : ''}Grupo ${escStats(g.group)}
                        ${isDeath ? '<span class="death-badge">GRUPO DE LA MUERTE</span>' : ''}
                    </span>
                    <span class="gi-score" style="color:${barColor};">${g.finished > 0 ? `${g.intensity}/100` : 'Pendiente'}</span>
                </div>
                <div class="gi-bar">
                    <div class="gi-bar-fill" style="width:${g.intensity}%; background:${barColor};"></div>
                </div>
                <div class="gi-meta">
                    <span><i class="fas fa-bolt"></i> Apretados: <b>${g.closePct}%</b></span>
                    <span><i class="fas fa-arrows-left-right"></i> Dif. media: <b>${g.avgDiff}</b></span>
                    <span><i class="fas fa-check"></i> Jugados: <b>${g.finished}/${g.totalMatches}</b></span>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Gráfico 7: Analítica de Pistas
 */
function renderCourtsChart() {
    const canvas = document.getElementById('chart-courts');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const courts = getCourtAnalytics(tournamentData, activeStatsCat);

    if (chartInstances.courts) chartInstances.courts.destroy();

    if (!courts || courts.length === 0) {
        chartInstances.courts = new Chart(ctx, {
            type: 'bar',
            data: { labels: ['Sin datos'], datasets: [{ label: 'Juegos/Partido', data: [0], backgroundColor: 'rgba(148,163,184,0.3)' }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
        return;
    }

    chartInstances.courts = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: courts.map(c => c.court),
            datasets: [{
                label: 'Juegos Medios / Partido',
                data: courts.map(c => c.avgGames),
                backgroundColor: 'rgba(139, 92, 246, 0.75)',
                borderColor: 'rgba(139, 92, 246, 1)',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.85)',
                    titleColor: '#ccff00',
                    callbacks: {
                        label: (context) => {
                            const c = courts[context.dataIndex];
                            return [
                                `Juegos/Partido: ${c.avgGames}`,
                                `Partidos jugados: ${c.matches}`,
                                `Partidos apretados: ${c.closeRate}%`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, ticks: { color: '#111111' }, grid: { color: 'rgba(0,0,0,0.08)' } },
                x: { ticks: { color: '#111111' }, grid: { display: false } }
            }
        }
    });
    canvas.parentElement.classList.add('loaded');
}

/**
 * Gráfico 1: Top 10 Parejas por Juegos a Favor
 */
function renderTopTeamsChart(teamStats) {
    const canvas = document.getElementById('chart-top-teams');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const topTeams = getTopTeamsByGamesFor(teamStats, 10);

    if (chartInstances.topTeams) chartInstances.topTeams.destroy();

    chartInstances.topTeams = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: topTeams.map(t => t.team.length > 22 ? t.team.substring(0, 20) + '...' : t.team),
            datasets: [{
                label: 'Juegos a Favor',
                data: topTeams.map(t => t.gamesFor),
                backgroundColor: 'rgba(204, 255, 0, 0.78)',
                borderColor: '#65a30d',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.85)',
                    titleColor: '#ccff00',
                    bodyColor: '#fff',
                    callbacks: {
                        title: (items) => topTeams[items[0].dataIndex].team,
                        label: (context) => {
                            const team = topTeams[context.dataIndex];
                            return [
                                `Juegos a Favor: ${team.gamesFor}`,
                                `Power Index: ${team.powerIndex}`,
                                `Partidos Ganados: ${team.won}/${team.played} (${team.winRate}%)`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, ticks: { color: '#111111' }, grid: { color: 'rgba(0, 0, 0, 0.08)' } },
                x: { ticks: { color: '#111111', maxRotation: 45, minRotation: 45 }, grid: { display: false } }
            }
        }
    });

    canvas.parentElement.classList.add('loaded');
}

/**
 * Gráfico 2: Distribución por Categoría
 */
function renderDistributionChart() {
    const canvas = document.getElementById('chart-distribution');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const distribution = getVictoryDistribution(tournamentData);

    const categories = Object.keys(distribution);
    const finishedCounts = categories.map(cat => distribution[cat].finishedMatches);

    if (chartInstances.distribution) chartInstances.distribution.destroy();

    chartInstances.distribution = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                label: 'Partidos Finalizados',
                data: finishedCounts,
                backgroundColor: [
                    'rgba(204, 255, 0, 0.85)',
                    'rgba(34, 197, 94, 0.85)',
                    'rgba(59, 130, 246, 0.85)',
                    'rgba(239, 68, 68, 0.85)',
                    'rgba(168, 85, 247, 0.85)'
                ],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#111111', padding: 14 } },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.85)',
                    titleColor: '#ccff00',
                    bodyColor: '#fff',
                    callbacks: {
                        label: (context) => {
                            const cat = categories[context.dataIndex];
                            const dist = distribution[cat];
                            return [
                                `Finalizados: ${dist.finishedMatches}`,
                                `En Juego: ${dist.liveMatches}`,
                                `Pendientes: ${dist.pendingMatches}`,
                                `Total: ${dist.totalMatches}`
                            ];
                        }
                    }
                }
            }
        }
    });

    canvas.parentElement.classList.add('loaded');
}

/**
 * Gráfico 3: Diferencia de Juegos (Top 10)
 */
function renderGameDiffChart(teamStats) {
    const canvas = document.getElementById('chart-game-diff');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const topDiff = getTeamsByGameDiff(teamStats, 10);

    if (chartInstances.gameDiff) chartInstances.gameDiff.destroy();

    chartInstances.gameDiff = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: topDiff.map(t => t.team.length > 22 ? t.team.substring(0, 20) + '...' : t.team),
            datasets: [{
                label: 'Diferencia de Juegos',
                data: topDiff.map(t => t.gameDiff),
                backgroundColor: topDiff.map(t => t.gameDiff >= 0 ? 'rgba(34, 197, 94, 0.75)' : 'rgba(239, 68, 68, 0.75)'),
                borderColor: topDiff.map(t => t.gameDiff >= 0 ? 'rgba(34, 197, 94, 1)' : 'rgba(239, 68, 68, 1)'),
                borderWidth: 2,
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.85)',
                    titleColor: '#ccff00',
                    bodyColor: '#fff',
                    callbacks: {
                        title: (items) => topDiff[items[0].dataIndex].team,
                        label: (context) => {
                            const team = topDiff[context.dataIndex];
                            return [
                                `Diferencia: ${team.gameDiff > 0 ? '+' : ''}${team.gameDiff}`,
                                `JF: ${team.gamesFor} | JC: ${team.gamesAgainst}`,
                                `Victorias: ${team.won}/${team.played}`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: { ticks: { color: '#111111' }, grid: { color: 'rgba(0, 0, 0, 0.08)' } },
                y: { ticks: { color: '#111111' }, grid: { display: false } }
            }
        }
    });

    canvas.parentElement.classList.add('loaded');
}

/**
 * Gráfico 4: Rendimiento por Horario
 */
function renderTimePerformanceChart(teamStats) {
    const canvas = document.getElementById('chart-time-performance');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const timePerf = getPerformanceByTimeSlot(teamStats);

    const slots = Object.keys(timePerf);
    const wins = slots.map(slot => timePerf[slot].wins);
    const losses = slots.map(slot => timePerf[slot].losses);

    if (chartInstances.timePerformance) chartInstances.timePerformance.destroy();

    chartInstances.timePerformance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: slots.length ? slots : ['Sin datos'],
            datasets: [
                {
                    label: 'Victorias',
                    data: slots.length ? wins : [0],
                    backgroundColor: 'rgba(34, 197, 94, 0.75)',
                    borderColor: 'rgba(34, 197, 94, 1)',
                    borderWidth: 2
                },
                {
                    label: 'Derrotas',
                    data: slots.length ? losses : [0],
                    backgroundColor: 'rgba(239, 68, 68, 0.75)',
                    borderColor: 'rgba(239, 68, 68, 1)',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#111111' } },
                tooltip: { backgroundColor: 'rgba(0, 0, 0, 0.85)', titleColor: '#ccff00', bodyColor: '#fff' }
            },
            scales: {
                y: { beginAtZero: true, ticks: { color: '#111111' }, grid: { color: 'rgba(0, 0, 0, 0.08)' } },
                x: { ticks: { color: '#111111' }, grid: { display: false } }
            }
        }
    });

    canvas.parentElement.classList.add('loaded');
}

/**
 * Gráfico 5: Evolución del Torneo
 */
function renderTimelineChart() {
    const canvas = document.getElementById('chart-timeline');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    const timeline = getTournamentTimeline(tournamentData);

    if (chartInstances.timeline) chartInstances.timeline.destroy();

    chartInstances.timeline = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeline.map(t => t.time),
            datasets: [
                {
                    label: 'Finalizados',
                    data: timeline.map(t => t.finished),
                    borderColor: 'rgba(34, 197, 94, 1)',
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'En Juego',
                    data: timeline.map(t => t.live),
                    borderColor: '#84cc16',
                    backgroundColor: 'rgba(204, 255, 0, 0.25)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Pendientes',
                    data: timeline.map(t => t.pending),
                    borderColor: 'rgba(59, 130, 246, 1)',
                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#111111' } },
                tooltip: { backgroundColor: 'rgba(0, 0, 0, 0.85)', titleColor: '#ccff00', bodyColor: '#fff' }
            },
            scales: {
                y: { beginAtZero: true, ticks: { color: '#111111' }, grid: { color: 'rgba(0, 0, 0, 0.08)' } },
                x: { ticks: { color: '#111111' }, grid: { display: false } }
            }
        }
    });

    canvas.parentElement.classList.add('loaded');
}

/**
 * Panel 6: Predicciones IA (El Oráculo)
 */
function renderPredictionsPanel(teamStats) {
    const container = document.querySelector('#predictions-container .predictions-list');
    if (!container) return;

    if (!teamStats || teamStats.length === 0) {
        container.innerHTML = '<div class="no-data">No hay suficientes datos para predicciones</div>';
        return;
    }

    try {
        const eloRatings = calculateEloRatings(teamStats);
        const favTeam = localStorage.getItem('somospadel_my_team') || '';
        const sortedByElo = Object.entries(eloRatings)
            .map(([team, rating]) => ({ team, rating }))
            .sort((a, b) => b.rating - a.rating);

        let topByElo = sortedByElo.slice(0, 8);
        if (favTeam) {
            const favEntry = sortedByElo.find(x => x.team === favTeam);
            if (favEntry) {
                topByElo = [favEntry, ...topByElo.filter(x => x.team !== favTeam)].slice(0, 8);
            }
        }

        container.innerHTML = topByElo.map(item => {
            const isFav = favTeam && item.team === favTeam;
            const stats = teamStats.find(t => t.team === item.team);
            const patterns = stats ? detectPerformancePatterns(stats) : null;

            const probability = ((item.rating - 1200) / 800 * 100).toFixed(1);
            const normalizedProb = Math.max(0, Math.min(100, probability));

            let trendHtml = '';
            if (patterns) {
                if (patterns.streakType === 'winning' && patterns.streakLength >= 2) {
                    trendHtml = `<span class="trend-badge hot" title="Racha de victorias: ${patterns.streakLength}"><i class="fas fa-fire"></i> HOT</span>`;
                } else if (patterns.streakType === 'losing' && patterns.streakLength >= 2) {
                    trendHtml = `<span class="trend-badge cold" title="Racha de derrotas: ${patterns.streakLength}"><i class="fas fa-snowflake"></i> COLD</span>`;
                }
            }

            return `
            <div class="prediction-item elite-oracle-card ${isFav ? 'is-my-oracle-card' : ''}">
                <div class="prediction-team">
                    <span class="prediction-team-name">${isFav ? '⭐ ' : ''}${escStats(item.team)} ${isFav ? '<span class="tu-pareja-chip">TU PAREJA</span>' : ''} ${trendHtml}</span>
                    <span class="prediction-probability">${normalizedProb}%</span>
                </div>
                <div class="prediction-bar">
                    <div class="prediction-bar-fill" style="width: ${normalizedProb}%"></div>
                </div>
                <div class="prediction-meta">
                    <div class="meta-stat">
                        <i class="fas fa-chart-line"></i> Elo: <b>${item.rating.toFixed(0)}</b>
                    </div>
                    <div class="meta-stat">
                        <i class="fas fa-bullseye"></i> Consistencia: <b>${patterns ? patterns.consistency : 'N/A'}%</b>
                    </div>
                    <div class="meta-stat">
                        <span class="win-loss-count ${stats && stats.won > stats.lost ? 'positive' : ''}">
                            ${stats ? `${stats.won}V - ${stats.lost}D` : '0V - 0D'}
                        </span>
                    </div>
                </div>
            </div>
        `;
        }).join('');
    } catch (error) {
        console.error('❌ Error rendering Oráculo:', error);
        container.innerHTML = '<div class="no-data">Error calculando predicciones</div>';
    }
}

/**
 * Invalidar caché cuando cambian los datos
 */
function invalidateStatsCache() {
    statsCache.data = null;
    statsCache.elo = null;
    statsCache.monteCarlo = null;
    statsCache.timestamp = null;
}

// Hook seguro para saveState
window.addEventListener('DOMContentLoaded', () => {
    if (typeof saveState === 'function') {
        const originalSaveState = saveState;
        saveState = function () {
            const result = originalSaveState.apply(this, arguments);
            invalidateStatsCache();

            const statsTab = document.getElementById('stats-tab');
            if (statsTab && statsTab.style.display !== 'none') {
                if (typeof renderStatsCharts === 'function') {
                    renderStatsCharts();
                }
            }
            return result;
        };
    }
});

// EXPORT GLOBALS
window.initStats = initStats;
window.renderStatsCharts = renderStatsCharts;
window.invalidateStatsCache = invalidateStatsCache;

console.log('📊 Stats Integration v2.0 (Somospadel Data Lab) loaded successfully');
