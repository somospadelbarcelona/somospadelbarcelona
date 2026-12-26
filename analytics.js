/**
 * ANALYTICS ENGINE v2.0 - SOMOSPADEL DATA LAB
 * Motor de Big Data deportivo y analítica avanzada de pádel
 * @version 2.0.0
 */

// ============================================
// CORE ANALYTICS FUNCTIONS (Backward Compatible + Big Data)
// ============================================

/**
 * Obtiene todos los partidos relevantes (grupos + playoffs si existen y tienen equipos reales)
 * @param {Object} tournamentData
 * @returns {Array}
 */
function getAllAnalyzableMatches(tournamentData) {
    if (!tournamentData) return [];
    const groupMatches = (tournamentData.matches || []).filter(m => m.stage === 'group');
    const playoffMatches = (tournamentData.playoffs || []).filter(m =>
        m && m.teamA && m.teamB &&
        !String(m.teamA).includes('TBD') && !String(m.teamB).includes('TBD') &&
        !String(m.teamA).startsWith('1º') && !String(m.teamA).startsWith('2º') &&
        !String(m.teamA).startsWith('Ganador') && !String(m.teamB).startsWith('Ganador')
    );
    return [...groupMatches, ...playoffMatches];
}

/**
 * Calcula estadísticas completas + métricas Big Data para todas las parejas del torneo
 * @param {Object} tournamentData - Datos del torneo
 * @returns {Array} Array de objetos con estadísticas por pareja
 */
function calculateTeamStats(tournamentData) {
    const stats = {};
    const allMatches = getAllAnalyzableMatches(tournamentData);

    allMatches.forEach(match => {
        if (!match.teamA || !match.teamB) return;

        [match.teamA, match.teamB].forEach(team => {
            if (!stats[team]) {
                stats[team] = {
                    team: team,
                    category: match.category,
                    group: match.group || 'Playoffs',
                    played: 0,
                    won: 0,
                    lost: 0,
                    draw: 0,
                    gamesFor: 0,
                    gamesAgainst: 0,
                    gameDiff: 0,
                    points: 0,
                    winRate: 0,
                    avgGamesFor: 0,
                    avgGamesAgainst: 0,
                    efficiency: 0,
                    // Big Data extended fields
                    clutchPlayed: 0,
                    clutchWon: 0,
                    clutchRate: 0,
                    blowoutWins: 0,
                    blowoutLosses: 0,
                    cleanSheets: 0,
                    currentStreak: 0,
                    streakType: 'none',
                    bestWinStreak: 0,
                    recentForm: [], // ['W','L','D']
                    sos: 50,        // Strength of Schedule (0-100)
                    powerIndex: 0,  // 0-100 composite index
                    consistency: 50,
                    radar: { attack: 50, defense: 50, clutch: 50, dominance: 50, consistency: 50, momentum: 50 },
                    archetype: { id: 'pending', label: 'Por Debutar', icon: 'fa-hourglass-half', color: '#94a3b8', desc: 'Aún sin partidos finalizados' },
                    matches: []
                };
            }
        });

        if (match.status === 'finished') {
            const scoreA = parseInt(match.scoreA) || 0;
            const scoreB = parseInt(match.scoreB) || 0;
            const diff = Math.abs(scoreA - scoreB);
            const isClutch = diff <= 2;
            const isBlowout = diff >= 3;

            stats[match.teamA].played++;
            stats[match.teamB].played++;

            stats[match.teamA].gamesFor += scoreA;
            stats[match.teamA].gamesAgainst += scoreB;
            stats[match.teamB].gamesFor += scoreB;
            stats[match.teamB].gamesAgainst += scoreA;

            const matchRecordA = {
                opponent: match.teamB,
                scoreFor: scoreA,
                scoreAgainst: scoreB,
                diff: scoreA - scoreB,
                time: match.time || '',
                court: match.court || '',
                stage: match.stage || 'group',
                result: scoreA > scoreB ? 'W' : (scoreB > scoreA ? 'L' : 'D')
            };
            const matchRecordB = {
                opponent: match.teamA,
                scoreFor: scoreB,
                scoreAgainst: scoreA,
                diff: scoreB - scoreA,
                time: match.time || '',
                court: match.court || '',
                stage: match.stage || 'group',
                result: scoreB > scoreA ? 'W' : (scoreA > scoreB ? 'L' : 'D')
            };

            stats[match.teamA].matches.push(matchRecordA);
            stats[match.teamB].matches.push(matchRecordB);

            if (isClutch) {
                stats[match.teamA].clutchPlayed++;
                stats[match.teamB].clutchPlayed++;
            }

            if (scoreA > scoreB) {
                stats[match.teamA].won++;
                stats[match.teamA].points += 3;
                stats[match.teamB].lost++;
                if (isClutch) stats[match.teamA].clutchWon++;
                if (isBlowout) {
                    stats[match.teamA].blowoutWins++;
                    stats[match.teamB].blowoutLosses++;
                }
                if (scoreB === 0) stats[match.teamA].cleanSheets++;
            } else if (scoreB > scoreA) {
                stats[match.teamB].won++;
                stats[match.teamB].points += 3;
                stats[match.teamA].lost++;
                if (isClutch) stats[match.teamB].clutchWon++;
                if (isBlowout) {
                    stats[match.teamB].blowoutWins++;
                    stats[match.teamA].blowoutLosses++;
                }
                if (scoreA === 0) stats[match.teamB].cleanSheets++;
            } else {
                stats[match.teamA].draw++;
                stats[match.teamB].draw++;
                stats[match.teamA].points += 1;
                stats[match.teamB].points += 1;
            }
        }
    });

    const teamsArray = Object.values(stats);

    // Primera pasada: métricas básicas, rachas y consistencia
    teamsArray.forEach(team => {
        // Ordenar partidos cronológicamente por hora
        team.matches.sort((a, b) => (a.time || '').localeCompare(b.time || ''));

        team.gameDiff = team.gamesFor - team.gamesAgainst;
        team.winRate = team.played > 0 ? Number((team.won / team.played * 100).toFixed(1)) : 0;
        team.avgGamesFor = team.played > 0 ? Number((team.gamesFor / team.played).toFixed(2)) : 0;
        team.avgGamesAgainst = team.played > 0 ? Number((team.gamesAgainst / team.played).toFixed(2)) : 0;
        team.clutchRate = team.clutchPlayed > 0 ? Number((team.clutchWon / team.clutchPlayed * 100).toFixed(1)) : null;

        team.efficiency = team.played > 0
            ? Number(((team.winRate * 0.7) + (team.gameDiff * 5)).toFixed(1))
            : 0;

        // Forma reciente y rachas
        team.recentForm = team.matches.slice(-5).map(m => m.result);

        let bestWin = 0;
        let runWin = 0;
        team.matches.forEach(m => {
            if (m.result === 'W') {
                runWin++;
                if (runWin > bestWin) bestWin = runWin;
            } else {
                runWin = 0;
            }
        });
        team.bestWinStreak = bestWin;

        if (team.matches.length > 0) {
            const lastRes = team.matches[team.matches.length - 1].result;
            let streak = 0;
            for (let i = team.matches.length - 1; i >= 0; i--) {
                if (team.matches[i].result === lastRes) streak++;
                else break;
            }
            team.currentStreak = streak;
            team.streakType = lastRes === 'W' ? 'winning' : (lastRes === 'L' ? 'losing' : 'draw');
        }

        // Consistencia (inversa de desviación estándar de diferencia de juegos)
        if (team.matches.length > 1) {
            const diffs = team.matches.map(m => m.diff);
            const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
            const variance = diffs.reduce((s, d) => s + Math.pow(d - mean, 2), 0) / diffs.length;
            team.consistency = Number(Math.max(15, Math.min(100, 100 - Math.sqrt(variance) * 14)).toFixed(1));
        } else if (team.matches.length === 1) {
            team.consistency = 70;
        } else {
            team.consistency = 0;
        }
    });

    // Segunda pasada: Strength of Schedule (SoS), Radar 6D, Power Index y Arquetipo DNA
    const catBaselines = {};
    teamsArray.forEach(t => {
        if (!catBaselines[t.category]) {
            catBaselines[t.category] = { maxGF: 1, maxGA: 1, maxDiff: 1 };
        }
        if (t.avgGamesFor > catBaselines[t.category].maxGF) catBaselines[t.category].maxGF = t.avgGamesFor;
        if (t.avgGamesAgainst > catBaselines[t.category].maxGA) catBaselines[t.category].maxGA = t.avgGamesAgainst;
        if (Math.abs(t.gameDiff) > catBaselines[t.category].maxDiff) catBaselines[t.category].maxDiff = Math.abs(t.gameDiff);
    });

    teamsArray.forEach(team => {
        if (team.played === 0) return;

        // Strength of Schedule (Win Rate medio de sus oponentes)
        let oppWinSum = 0;
        let oppCount = 0;
        team.matches.forEach(m => {
            const opp = stats[m.opponent];
            if (opp && opp.played > 0) {
                oppWinSum += opp.winRate;
                oppCount++;
            }
        });
        team.sos = oppCount > 0 ? Number((oppWinSum / oppCount).toFixed(1)) : 50;

        const base = catBaselines[team.category] || { maxGF: 6, maxGA: 6, maxDiff: 6 };
        const attackScore = Math.min(100, Math.round((team.avgGamesFor / Math.max(base.maxGF, 4)) * 100));
        const defenseScore = Math.min(100, Math.max(10, Math.round((1 - (team.avgGamesAgainst / Math.max(base.maxGA + 1, 6))) * 100)));
        const clutchScore = team.clutchRate !== null ? Math.round(team.clutchRate) : Math.round(team.winRate * 0.8 + 10);
        const avgDiff = team.gameDiff / team.played;
        const dominanceScore = Math.min(100, Math.max(5, Math.round(50 + avgDiff * 11 + team.blowoutWins * 6)));
        const consistencyScore = Math.round(team.consistency);

        // Momentum: últimos 3 partidos ponderados
        const recent = team.matches.slice(-3);
        let momPoints = 0;
        recent.forEach((m, idx) => {
            const w = idx + 1;
            momPoints += (m.result === 'W' ? 1 : (m.result === 'D' ? 0.5 : 0)) * w;
        });
        const maxMom = recent.reduce((s, _, idx) => s + (idx + 1), 0) || 1;
        const momentumScore = Math.round((momPoints / maxMom) * 100);

        team.radar = {
            attack: attackScore,
            defense: defenseScore,
            clutch: clutchScore,
            dominance: dominanceScore,
            consistency: consistencyScore,
            momentum: momentumScore
        };

        // Power Index (0-100) estilo ATP/Premier Padel Insights
        const rawPower =
            (team.winRate * 0.34) +
            (dominanceScore * 0.22) +
            (team.sos * 0.16) +
            (attackScore * 0.10) +
            (defenseScore * 0.10) +
            (momentumScore * 0.08);
        team.powerIndex = Number(Math.min(99.9, Math.max(10, rawPower)).toFixed(1));

        // Asignar Arquetipo DNA
        team.archetype = determineTeamArchetype(team);
    });

    return teamsArray;
}

/**
 * Determina el perfil / arquetipo de juego de una pareja basado en Big Data
 */
function determineTeamArchetype(team) {
    if (!team || team.played === 0) {
        return { id: 'pending', label: 'Por Debutar', icon: 'fa-hourglass-half', color: '#94a3b8', desc: 'Esperando primer resultado' };
    }
    if (team.radar.attack >= 82 && team.radar.dominance >= 78 && team.winRate >= 70) {
        return { id: 'bulldozer', label: 'Apisonadora', icon: 'fa-meteor', color: '#ef4444', desc: 'Ataque demoledor y victorias contundentes' };
    }
    if (team.radar.defense >= 80 && team.avgGamesAgainst <= 2.5) {
        return { id: 'wall', label: 'La Muralla', icon: 'fa-shield-halved', color: '#3b82f6', desc: 'Casi imposible hacerles juegos' };
    }
    if (team.clutchPlayed >= 1 && team.clutchRate >= 75) {
        return { id: 'clutch', label: 'Clutch Masters', icon: 'fa-snowflake', color: '#06b6d4', desc: 'Sangre fría en los finales apretados' };
    }
    if (team.sos >= 58 && team.winRate >= 50) {
        return { id: 'giantkiller', label: 'Matagigantes', icon: 'fa-crown', color: '#f59e0b', desc: 'Brillan contra los rivales más duros' };
    }
    if (team.streakType === 'winning' && team.currentStreak >= 2) {
        return { id: 'onfire', label: 'En Llamas', icon: 'fa-fire', color: '#f97316', desc: `Racha activa de ${team.currentStreak} victorias` };
    }
    if (team.radar.consistency >= 80) {
        return { id: 'sniper', label: 'Francotiradores', icon: 'fa-crosshairs', color: '#10b981', desc: 'Regularidad milimétrica partido a partido' };
    }
    return { id: 'warrior', label: 'Guerreros', icon: 'fa-bolt', color: '#8b5cf6', desc: 'Ritmo competitivo y lucha en cada bola' };
}

/**
 * Calcula los Récords / Hall of Fame en vivo del torneo (o categoría)
 */
function getTournamentRecords(tournamentData, teamStats, category = null) {
    const filteredTeams = (teamStats || []).filter(t => t.played > 0 && (!category || t.category === category));
    const matches = getAllAnalyzableMatches(tournamentData).filter(m =>
        m.status === 'finished' && (!category || m.category === category)
    );

    const bestAttack = [...filteredTeams].sort((a, b) => b.avgGamesFor - a.avgGamesFor || b.gamesFor - a.gamesFor)[0] || null;
    const bestDefense = [...filteredTeams].sort((a, b) => a.avgGamesAgainst - b.avgGamesAgainst || b.played - a.played)[0] || null;
    const bestStreak = [...filteredTeams].sort((a, b) => b.bestWinStreak - a.bestWinStreak || b.winRate - a.winRate)[0] || null;
    const bestClutch = [...filteredTeams]
        .filter(t => t.clutchPlayed > 0)
        .sort((a, b) => (b.clutchWon - a.clutchWon) || (b.clutchRate - a.clutchRate))[0] || null;

    let biggestBlowout = null;
    let mostEpicMatch = null;

    matches.forEach(m => {
        const sA = parseInt(m.scoreA) || 0;
        const sB = parseInt(m.scoreB) || 0;
        const diff = Math.abs(sA - sB);
        const total = sA + sB;

        if (!biggestBlowout || diff > biggestBlowout.diff || (diff === biggestBlowout.diff && total > biggestBlowout.total)) {
            biggestBlowout = {
                winner: sA >= sB ? m.teamA : m.teamB,
                loser: sA >= sB ? m.teamB : m.teamA,
                score: `${Math.max(sA, sB)} - ${Math.min(sA, sB)}`,
                diff,
                total,
                category: m.category
            };
        }

        // Partido más épico: muchos juegos y poca diferencia
        const epicScore = total * 2 - diff * 3;
        if (!mostEpicMatch || epicScore > mostEpicMatch.epicScore) {
            mostEpicMatch = {
                teamA: m.teamA,
                teamB: m.teamB,
                score: `${sA} - ${sB}`,
                total,
                diff,
                epicScore,
                category: m.category
            };
        }
    });

    return {
        bestAttack,
        bestDefense,
        bestStreak,
        bestClutch,
        biggestBlowout,
        mostEpicMatch
    };
}

/**
 * Calcula el índice de competitividad de cada grupo ("Grupo de la Muerte")
 */
function getGroupCompetitiveness(tournamentData, teamStats, category = null) {
    const matches = (tournamentData.matches || []).filter(m =>
        m.stage === 'group' && (!category || m.category === category)
    );
    const groups = {};

    matches.forEach(m => {
        const key = `${m.category} · Grupo ${m.group}`;
        if (!groups[key]) {
            groups[key] = {
                key,
                category: m.category,
                group: m.group,
                totalMatches: 0,
                finished: 0,
                closeMatches: 0,
                totalGames: 0,
                totalDiff: 0
            };
        }
        groups[key].totalMatches++;
        if (m.status === 'finished') {
            const sA = parseInt(m.scoreA) || 0;
            const sB = parseInt(m.scoreB) || 0;
            const diff = Math.abs(sA - sB);
            groups[key].finished++;
            groups[key].totalGames += (sA + sB);
            groups[key].totalDiff += diff;
            if (diff <= 2) groups[key].closeMatches++;
        }
    });

    return Object.values(groups).map(g => {
        const avgDiff = g.finished > 0 ? g.totalDiff / g.finished : 0;
        const closePct = g.finished > 0 ? (g.closeMatches / g.finished) * 100 : 0;
        const avgGames = g.finished > 0 ? g.totalGames / g.finished : 0;
        // Índice de dureza (0-100): más partidos cerrados + menor diferencia media + más juegos
        const intensity = g.finished > 0
            ? Math.min(100, Math.max(15, Math.round((closePct * 0.5) + Math.max(0, 40 - avgDiff * 8) + avgGames * 2)))
            : 0;
        return {
            ...g,
            avgDiff: Number(avgDiff.toFixed(2)),
            closePct: Number(closePct.toFixed(0)),
            avgGames: Number(avgGames.toFixed(1)),
            intensity
        };
    }).sort((a, b) => b.intensity - a.intensity || b.finished - a.finished);
}

/**
 * Analítica por Pista (juegos medios y partidos)
 */
function getCourtAnalytics(tournamentData, category = null) {
    const matches = getAllAnalyzableMatches(tournamentData).filter(m =>
        m.status === 'finished' && m.court && (!category || m.category === category)
    );
    const courts = {};
    matches.forEach(m => {
        const c = String(m.court).trim();
        if (!courts[c]) courts[c] = { court: c, matches: 0, totalGames: 0, closeMatches: 0 };
        const sA = parseInt(m.scoreA) || 0;
        const sB = parseInt(m.scoreB) || 0;
        courts[c].matches++;
        courts[c].totalGames += (sA + sB);
        if (Math.abs(sA - sB) <= 2) courts[c].closeMatches++;
    });

    return Object.values(courts).map(c => ({
        ...c,
        avgGames: Number((c.totalGames / c.matches).toFixed(1)),
        closeRate: Number(((c.closeMatches / c.matches) * 100).toFixed(0))
    })).sort((a, b) => a.court.localeCompare(b.court, undefined, { numeric: true }));
}

/**
 * Obtiene el historial directo Head-to-Head entre dos parejas
 */
function getHeadToHeadHistory(teamAName, teamBName, tournamentData) {
    const matches = getAllAnalyzableMatches(tournamentData).filter(m =>
        m.status === 'finished' &&
        ((m.teamA === teamAName && m.teamB === teamBName) ||
         (m.teamA === teamBName && m.teamB === teamAName))
    );
    let winsA = 0, winsB = 0, draws = 0;
    const list = matches.map(m => {
        const isAFirst = m.teamA === teamAName;
        const sA = parseInt(isAFirst ? m.scoreA : m.scoreB) || 0;
        const sB = parseInt(isAFirst ? m.scoreB : m.scoreA) || 0;
        if (sA > sB) winsA++;
        else if (sB > sA) winsB++;
        else draws++;
        return { scoreA: sA, scoreB: sB, stage: m.stage, time: m.time, court: m.court };
    });
    return { played: matches.length, winsA, winsB, draws, matches: list };
}

/**
 * Obtiene las mejores parejas por juegos a favor
 */
function getTopTeamsByGamesFor(teamStats, limit = 10) {
    return teamStats
        .filter(t => t.played > 0)
        .sort((a, b) => b.gamesFor - a.gamesFor)
        .slice(0, limit);
}

/**
 * Obtiene equipos ordenados por diferencia de juegos
 */
function getTeamsByGameDiff(teamStats, limit = 10) {
    return teamStats
        .filter(t => t.played > 0)
        .sort((a, b) => b.gameDiff - a.gameDiff)
        .slice(0, limit);
}

/**
 * Calcula distribución de victorias por categoría
 */
function getVictoryDistribution(tournamentData) {
    const distribution = {};

    (tournamentData.categories || []).forEach(cat => {
        distribution[cat] = {
            category: cat,
            totalMatches: 0,
            finishedMatches: 0,
            pendingMatches: 0,
            liveMatches: 0
        };
    });

    (tournamentData.matches || [])
        .filter(m => m.stage === 'group')
        .forEach(match => {
            const cat = match.category;
            if (distribution[cat]) {
                distribution[cat].totalMatches++;

                if (match.status === 'finished') {
                    distribution[cat].finishedMatches++;
                } else if (match.status === 'live') {
                    distribution[cat].liveMatches++;
                } else {
                    distribution[cat].pendingMatches++;
                }
            }
        });

    return distribution;
}

/**
 * Analiza rendimiento por franja horaria
 */
function getPerformanceByTimeSlot(teamStats) {
    const timeSlots = {};

    teamStats.forEach(team => {
        team.matches.forEach(match => {
            if (!match.time || !match.time.includes(':')) return;
            const hour = parseInt(match.time.split(':')[0]);
            if (isNaN(hour)) return;
            const slot = `${String(hour).padStart(2, '0')}:00-${String(hour + 1).padStart(2, '0')}:00`;
            if (!timeSlots[slot]) {
                timeSlots[slot] = { wins: 0, losses: 0, totalGames: 0 };
            }
            timeSlots[slot].totalGames += match.scoreFor;
            if (match.scoreFor > match.scoreAgainst) timeSlots[slot].wins++;
            else if (match.scoreFor < match.scoreAgainst) timeSlots[slot].losses++;
        });
    });

    // Ordenar cronológicamente
    const ordered = {};
    Object.keys(timeSlots).sort().forEach(k => { ordered[k] = timeSlots[k]; });
    return ordered;
}

/**
 * Genera timeline de evolución del torneo
 */
function getTournamentTimeline(tournamentData) {
    const timeline = {};

    (tournamentData.matches || [])
        .filter(m => m.stage === 'group')
        .forEach(match => {
            const time = match.time || '00:00';
            if (!timeline[time]) {
                timeline[time] = { time, finished: 0, live: 0, pending: 0, total: 0 };
            }

            timeline[time].total++;
            if (match.status === 'finished') timeline[time].finished++;
            else if (match.status === 'live') timeline[time].live++;
            else timeline[time].pending++;
        });

    return Object.values(timeline).sort((a, b) => {
        const [ha, ma] = a.time.split(':').map(Number);
        const [hb, mb] = b.time.split(':').map(Number);
        return (ha * 60 + (ma || 0)) - (hb * 60 + (mb || 0));
    });
}

/**
 * Extrae estadísticas individuales de jugadores
 */
function getPlayerIndividualStats(teamStats) {
    const playerStats = {};

    teamStats.forEach(team => {
        const players = team.team.split(' / ').map(p => p.trim());

        players.forEach(player => {
            if (!playerStats[player]) {
                playerStats[player] = {
                    name: player,
                    teams: [],
                    totalPlayed: 0,
                    totalWon: 0,
                    totalGamesFor: 0,
                    totalGamesAgainst: 0,
                    categories: new Set()
                };
            }

            playerStats[player].teams.push(team.team);
            playerStats[player].totalPlayed += team.played;
            playerStats[player].totalWon += team.won;
            playerStats[player].totalGamesFor += team.gamesFor;
            playerStats[player].totalGamesAgainst += team.gamesAgainst;
            playerStats[player].categories.add(team.category);
        });
    });

    Object.values(playerStats).forEach(player => {
        player.categories = Array.from(player.categories);
        player.winRate = player.totalPlayed > 0
            ? (player.totalWon / player.totalPlayed * 100).toFixed(1)
            : 0;
        player.avgGamesFor = player.totalPlayed > 0
            ? (player.totalGamesFor / player.totalPlayed).toFixed(2)
            : 0;
    });

    return playerStats;
}

/**
 * Obtiene KPIs generales del torneo (o categoría filtrada)
 */
function getTournamentKPIs(tournamentData, teamStats, category = null) {
    const groupMatches = (tournamentData.matches || []).filter(m =>
        m.stage === 'group' && (!category || m.category === category)
    );
    const finishedMatches = groupMatches.filter(m => m.status === 'finished');

    const totalGames = finishedMatches.reduce((sum, m) => {
        return sum + (parseInt(m.scoreA) || 0) + (parseInt(m.scoreB) || 0);
    }, 0);

    const closeMatches = finishedMatches.filter(m =>
        Math.abs((parseInt(m.scoreA) || 0) - (parseInt(m.scoreB) || 0)) <= 2
    ).length;

    const avgGamesPerMatch = finishedMatches.length > 0
        ? (totalGames / finishedMatches.length).toFixed(1)
        : '0.0';

    const ranked = [...(teamStats || [])]
        .filter(t => t.played > 0)
        .sort((a, b) => b.powerIndex - a.powerIndex || b.efficiency - a.efficiency);

    const topTeam = ranked.length > 0 ? ranked[0] : null;

    return {
        totalMatches: groupMatches.length,
        finishedMatches: finishedMatches.length,
        liveMatches: groupMatches.filter(m => m.status === 'live').length,
        pendingMatches: groupMatches.filter(m => m.status === 'pending').length,
        completionRate: groupMatches.length > 0
            ? (finishedMatches.length / groupMatches.length * 100).toFixed(1)
            : '0',
        totalGames: totalGames,
        avgGamesPerMatch: avgGamesPerMatch,
        closeMatchesRate: finishedMatches.length > 0
            ? Math.round((closeMatches / finishedMatches.length) * 100)
            : 0,
        totalTeams: (teamStats || []).length,
        topTeam: topTeam ? topTeam.team : 'Pendiente',
        topTeamPower: topTeam ? topTeam.powerIndex : 0,
        topTeamEfficiency: topTeam ? topTeam.efficiency : 0
    };
}

// ============================================
// EXPORT
// ============================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateTeamStats,
        determineTeamArchetype,
        getTournamentRecords,
        getGroupCompetitiveness,
        getCourtAnalytics,
        getHeadToHeadHistory,
        getTopTeamsByGamesFor,
        getTeamsByGameDiff,
        getVictoryDistribution,
        getPerformanceByTimeSlot,
        getTournamentTimeline,
        getPlayerIndividualStats,
        getTournamentKPIs
    };
}

console.log('📊 Analytics Engine v2.0 (Somospadel Data Lab) loaded successfully');
