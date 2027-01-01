/* ==========================================================================
   SOMOSPADEL BCN — EXPERIENCE PACK
   1. Offline / Connection Status Pill
   2. Sticky "Mi Próximo Partido" Card + Countdown + 10-min Reminder
   3. Live Court Call Banner (Firebase court_calls)
   4. Quick Player Score Report (Firebase pending_scores)
   5. 1-Click Instagram Story 9:16 PNG Generator (Canvas)
   6. Automatic Tournament Badges / Logros
   7. Finals Porra / Quiniela + Live Leaderboard (Firebase predictions)
   8. Photo Gallery + VIP Next Tournament Lead Capture (Firebase vip_leads)
   9. Sponsor Impressions & Clicks Tracker (Firebase sponsor_metrics)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_FAV_KEY = 'somospadel_exp_my_team';
  const STORAGE_LAST_SYNC = 'somospadel_exp_last_sync';
  const STORAGE_PRED_NAME = 'somospadel_exp_pred_name';

  let lastSyncTs = Number(localStorage.getItem(STORAGE_LAST_SYNC) || Date.now());
  let activeCourtCall = null;
  let galleryUrl = '';
  let reminderTimer = null;
  let countdownInterval = null;

  // Lazy-load helper for secondary scripts
  window.loadScriptOnce = function (src) {
    window.__loadedScripts = window.__loadedScripts || {};
    if (window.__loadedScripts[src]) return window.__loadedScripts[src];
    window.__loadedScripts[src] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return window.__loadedScripts[src];
  };

  function getDb() {
    if (window.db) return window.db;
    if (window.firebase && firebase.database) return firebase.database();
    return null;
  }

  function getTournamentData() {
    return window.tournamentData || window.state || null;
  }

  function getAllMatches() {
    const td = getTournamentData();
    if (!td) return [];
    const list = [];
    if (Array.isArray(td.matches)) list.push(...td.matches);
    if (Array.isArray(td.playoffs)) list.push(...td.playoffs);
    if (td.categories && typeof td.categories === 'object') {
      Object.values(td.categories).forEach(cat => {
        if (cat && Array.isArray(cat.matches)) list.push(...cat.matches);
        if (cat && Array.isArray(cat.playoffs)) list.push(...cat.playoffs);
      });
    }
    return list;
  }

  function getAllTeams() {
    const set = new Set();
    const td = getTournamentData();
    if (td && Array.isArray(td.teams)) {
      td.teams.forEach(t => {
        const name = typeof t === 'string' ? t : (t && (t.name || t.teamName || t.players));
        if (name) set.add(String(name).trim());
      });
    }
    getAllMatches().forEach(m => {
      const a = m.teamA || m.team1 || m.pair1 || m.home;
      const b = m.teamB || m.team2 || m.pair2 || m.away;
      if (a && a !== 'TBD' && a !== 'Por definir') set.add(String(a).trim());
      if (b && b !== 'TBD' && b !== 'Por definir') set.add(String(b).trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }

  function getMyTeam() {
    if (typeof window.getFavoriteTeam === 'function') {
      const f = window.getFavoriteTeam();
      if (f) return f;
    }
    return localStorage.getItem('favoriteTeam') || localStorage.getItem(STORAGE_FAV_KEY) || '';
  }

  function setMyTeam(teamName) {
    localStorage.setItem(STORAGE_FAV_KEY, teamName || '');
    localStorage.setItem('favoriteTeam', teamName || '');
    if (typeof window.setFavoriteTeam === 'function') {
      try { window.setFavoriteTeam(teamName); } catch (_) {}
    }
    renderNextMatchDock();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function notifyToast(msg, type) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg, type || 'info', 3000);
      return;
    }
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = 'position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:10090;background:#0f172a;color:#fff;border:1px solid #84cc16;padding:10px 16px;border-radius:12px;font-weight:700;font-size:0.85rem;box-shadow:0 10px 30px rgba(0,0,0,0.5);';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // --------------------------------------------------------------------------
  // 1. OFFLINE STATUS PILL
  // --------------------------------------------------------------------------
  function initOfflineMonitor() {
    if (document.getElementById('exp-offline-pill')) return;
    const pill = document.createElement('div');
    pill.id = 'exp-offline-pill';
    pill.innerHTML = '<span class="exp-dot"></span><span id="exp-offline-text">Sin conexión · mostrando últimos datos</span>';
    document.body.appendChild(pill);

    let firebaseConnected = true;

    function updatePill() {
      const offline = !navigator.onLine || !firebaseConnected;
      const mins = Math.max(0, Math.floor((Date.now() - lastSyncTs) / 60000));
      const txt = document.getElementById('exp-offline-text');
      if (txt) {
        txt.textContent = mins > 0
          ? `Sin conexión · últimos datos (hace ${mins} min)`
          : 'Sin conexión · mostrando últimos datos guardados';
      }
      pill.classList.toggle('visible', offline);
    }

    window.addEventListener('online', () => {
      lastSyncTs = Date.now();
      localStorage.setItem(STORAGE_LAST_SYNC, String(lastSyncTs));
      updatePill();
    });
    window.addEventListener('offline', updatePill);

    const db = getDb();
    if (db) {
      db.ref('.info/connected').on('value', snap => {
        firebaseConnected = !!snap.val();
        if (firebaseConnected) {
          lastSyncTs = Date.now();
          localStorage.setItem(STORAGE_LAST_SYNC, String(lastSyncTs));
        }
        updatePill();
      });
    }
    setInterval(updatePill, 20000);
  }

  // --------------------------------------------------------------------------
  // 2. LIVE COURT CALL BANNER
  // --------------------------------------------------------------------------
  function initCourtCallListener() {
    if (!document.getElementById('exp-court-call-banner')) {
      const b = document.createElement('div');
      b.id = 'exp-court-call-banner';
      b.innerHTML = `
        <div class="exp-call-badge" id="exp-call-court">PISTA</div>
        <div class="exp-call-body">
          <div class="exp-call-title" id="exp-call-title">Llamada a pista</div>
          <div class="exp-call-sub" id="exp-call-sub"></div>
        </div>
        <button type="button" class="exp-call-close" aria-label="Cerrar">&times;</button>
      `;
      b.querySelector('.exp-call-close').addEventListener('click', () => {
        b.classList.remove('visible');
      });
      document.body.appendChild(b);
    }

    const db = getDb();
    if (!db) return;

    db.ref('court_calls/current').on('value', snap => {
      const data = snap.val();
      const banner = document.getElementById('exp-court-call-banner');
      if (!banner) return;
      if (!data || !data.active) {
        activeCourtCall = null;
        banner.classList.remove('visible');
        return;
      }
      // Ignore stale calls older than 45 minutes
      if (data.ts && (Date.now() - data.ts) > 45 * 60 * 1000) {
        banner.classList.remove('visible');
        return;
      }
      const isNew = !activeCourtCall || activeCourtCall.ts !== data.ts;
      activeCourtCall = data;
      document.getElementById('exp-call-court').textContent = `PISTA ${data.court || ''}`;
      document.getElementById('exp-call-title').textContent = data.players || '¡A pista ahora!';
      document.getElementById('exp-call-sub').textContent = data.message || 'Acudid a pista para iniciar el partido.';
      banner.classList.add('visible');

      if (isNew && navigator.vibrate) {
        const myTeam = getMyTeam().toLowerCase();
        if (myTeam && String(data.players || '').toLowerCase().includes(myTeam)) {
          navigator.vibrate([200, 100, 200]);
        }
      }
    });

    db.ref('tournament_event/galleryUrl').on('value', snap => {
      galleryUrl = snap.val() || '';
    });
  }

  // --------------------------------------------------------------------------
  // 3. AUTOMATIC BADGES / LOGROS
  // --------------------------------------------------------------------------
  function computeTeamBadges(teamName) {
    if (!teamName) return [];
    const target = teamName.toLowerCase();
    const matches = getAllMatches().filter(m => {
      const a = String(m.teamA || m.team1 || m.pair1 || '').toLowerCase();
      const b = String(m.teamB || m.team2 || m.pair2 || '').toLowerCase();
      return a === target || b === target;
    });

    let played = 0, wins = 0, gamesFor = 0, gamesAgainst = 0, tiebreaksWon = 0, comebacks = 0;

    matches.forEach(m => {
      const score = String(m.score || m.result || '').trim();
      if (!score || m.status === 'pending') return;
      const a = String(m.teamA || m.team1 || m.pair1 || '').toLowerCase();
      const isA = a === target;
      const sets = score.split(/[\s,]+/).filter(s => /^\d+[-/]\d+$/.test(s));
      if (!sets.length) return;
      played++;
      let setsA = 0, setsB = 0;
      sets.forEach((s, idx) => {
        const [ga, gb] = s.split(/[-/]/).map(Number);
        gamesFor += isA ? ga : gb;
        gamesAgainst += isA ? gb : ga;
        if (ga > gb) setsA++; else if (gb > ga) setsB++;
        if ((ga === 7 && gb === 6 && isA) || (gb === 7 && ga === 6 && !isA)) tiebreaksWon++;
        if (idx === 0 && ((isA && ga < gb) || (!isA && gb < ga))) {
          // lost first set, check if won match below
          m.__lostFirst = true;
        }
      });
      const won = isA ? setsA > setsB : setsB > setsA;
      if (won) {
        wins++;
        if (m.__lostFirst) comebacks++;
      }
    });

    const badges = [];
    if (played >= 2 && wins === played) badges.push('🔥 Invictos');
    if (played >= 1 && gamesAgainst <= played * 3) badges.push('🧱 Muro');
    if (tiebreaksWon >= 1) badges.push('⚡ Tie-break Killer');
    if (comebacks >= 1) badges.push('🦁 Remontada del día');
    if (gamesFor >= 18) badges.push('🚀 Máquina de juegos');
    if (!badges.length && played > 0) badges.push('🎾 En competición');
    return badges;
  }

  // --------------------------------------------------------------------------
  // 4. STICKY "MI PRÓXIMO PARTIDO" DOCK
  // --------------------------------------------------------------------------
  function parseMatchTime(timeStr) {
    if (!timeStr) return null;
    const m = String(timeStr).match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const d = new Date();
    d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return d;
  }

  function findNextMatchForTeam(teamName) {
    if (!teamName) return null;
    const target = teamName.toLowerCase();
    const teamMatches = getAllMatches().filter(m => {
      const a = String(m.teamA || m.team1 || m.pair1 || '').toLowerCase();
      const b = String(m.teamB || m.team2 || m.pair2 || '').toLowerCase();
      return a === target || b === target;
    });
    const pending = teamMatches.find(m => !m.score && !m.result && m.status !== 'completed' && m.status !== 'finished');
    return pending || teamMatches[teamMatches.length - 1] || null;
  }

  function renderNextMatchDock() {
    let dock = document.getElementById('exp-next-match-dock');
    if (!dock) {
      dock = document.createElement('section');
      dock.id = 'exp-next-match-dock';
      const main = document.querySelector('main') || document.querySelector('.dashboard-container') || document.body;
      main.prepend(dock);
    }

    const myTeam = getMyTeam();
    if (!myTeam) {
      dock.innerHTML = `
        <div class="exp-nm-card">
          <div class="exp-nm-top">
            <span class="exp-nm-kicker"><i class="fas fa-bolt"></i> Modo Jugador · Mi Próximo Partido</span>
          </div>
          <div class="exp-nm-main">
            <div>
              <div class="exp-nm-teams">Selecciona tu pareja para fijar tu horario y pista aquí</div>
              <div class="exp-nm-meta">Recibe cuenta atrás, avisos de pista, tus logros y genera tu Story 9:16 en 1 clic.</div>
            </div>
            <button type="button" class="exp-btn exp-btn-primary" id="exp-pick-team-btn">
              <i class="fas fa-user-check"></i> Elegir mi pareja
            </button>
          </div>
        </div>
      `;
      dock.querySelector('#exp-pick-team-btn').addEventListener('click', openTeamPickerModal);
      return;
    }

    const nextMatch = findNextMatchForTeam(myTeam);
    const badges = computeTeamBadges(myTeam);
    const teamA = nextMatch ? (nextMatch.teamA || nextMatch.team1 || nextMatch.pair1 || myTeam) : myTeam;
    const teamB = nextMatch ? (nextMatch.teamB || nextMatch.team2 || nextMatch.pair2 || 'Por definir') : 'Sin partido asignado';
    const court = nextMatch ? (nextMatch.court || nextMatch.pista || 'Por asignar') : '—';
    const time = nextMatch ? (nextMatch.time || nextMatch.hora || 'Por confirmar') : '—';
    const score = nextMatch ? (nextMatch.score || nextMatch.result || '') : '';

    dock.innerHTML = `
      <div class="exp-nm-card">
        <div class="exp-nm-top">
          <span class="exp-nm-kicker"><i class="fas fa-table-tennis"></i> ${score ? 'Último partido' : 'Mi Próximo Partido'} · ${escapeHtml(myTeam)}</span>
          <span class="exp-nm-countdown" id="exp-nm-countdown">${score ? 'Finalizado: ' + escapeHtml(score) : 'Calculando...'}</span>
        </div>
        <div class="exp-nm-main">
          <div>
            <div class="exp-nm-teams">${escapeHtml(teamA)} <span style="color:#94a3b8;font-weight:600;">vs</span> ${escapeHtml(teamB)}</div>
            <div class="exp-nm-meta">
              <span class="exp-nm-pill"><i class="fas fa-map-marker-alt"></i> Pista ${escapeHtml(court)}</span>
              <span class="exp-nm-pill"><i class="fas fa-clock"></i> ${escapeHtml(time)}</span>
            </div>
            ${badges.length ? `<div class="exp-nm-badges">${badges.map(b => `<span class="exp-badge-chip">${b}</span>`).join('')}</div>` : ''}
          </div>
        </div>
        <div class="exp-nm-actions">
          <button type="button" class="exp-btn exp-btn-primary" id="exp-btn-report-score"><i class="fas fa-check-double"></i> Enviar resultado</button>
          <button type="button" class="exp-btn exp-btn-gold" id="exp-btn-story"><i class="fab fa-instagram"></i> Story 9:16</button>
          <button type="button" class="exp-btn" id="exp-btn-remind"><i class="fas fa-bell"></i> Avisar 10m antes</button>
          <button type="button" class="exp-btn" id="exp-btn-change-team"><i class="fas fa-exchange-alt"></i> Cambiar pareja</button>
        </div>
      </div>
    `;

    dock.querySelector('#exp-btn-report-score').addEventListener('click', () => openScoreReportModal(nextMatch, myTeam));
    dock.querySelector('#exp-btn-story').addEventListener('click', () => generateStoryPng({ myTeam, match: nextMatch, badges }));
    dock.querySelector('#exp-btn-remind').addEventListener('click', () => scheduleLocalReminder(time, court, teamA, teamB));
    dock.querySelector('#exp-btn-change-team').addEventListener('click', openTeamPickerModal);

    if (countdownInterval) clearInterval(countdownInterval);
    if (!score && nextMatch && time) {
      const updateCd = () => {
        const el = document.getElementById('exp-nm-countdown');
        if (!el) return;
        const dt = parseMatchTime(time);
        if (!dt) { el.textContent = `Hora: ${time}`; return; }
        const diffMs = dt.getTime() - Date.now();
        if (diffMs <= 0 && diffMs > -45 * 60 * 1000) {
          el.textContent = '🔴 EN JUEGO / A PISTA';
        } else if (diffMs > 0) {
          const mins = Math.ceil(diffMs / 60000);
          const h = Math.floor(mins / 60);
          const m = mins % 60;
          el.textContent = h > 0 ? `Empieza en ${h}h ${m}m` : `Empieza en ${m} min`;
        } else {
          el.textContent = `Turno ${time}`;
        }
      };
      updateCd();
      countdownInterval = setInterval(updateCd, 30000);
    }
  }

  function scheduleLocalReminder(timeStr, court, teamA, teamB) {
    const dt = parseMatchTime(timeStr);
    if (!dt) {
      notifyToast('Hora del partido aún no confirmada.', 'warning');
      return;
    }
    const triggerMs = dt.getTime() - 10 * 60 * 1000 - Date.now();
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    if (reminderTimer) clearTimeout(reminderTimer);
    if (triggerMs <= 0) {
      notifyToast(`¡Tu partido en Pista ${court} empieza en menos de 10 min!`, 'success');
      return;
    }
    reminderTimer = setTimeout(() => {
      const msg = `¡En 10 min juegas en Pista ${court}! (${teamA} vs ${teamB})`;
      notifyToast(msg, 'success');
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('SomosPadel BCN · Aviso de partido', { body: msg });
      }
    }, triggerMs);
    notifyToast(`Aviso activado: te notificaremos 10 min antes (${timeStr}).`, 'success');
  }

  // --------------------------------------------------------------------------
  // 5. COMMUNITY STRIP (Porra, Logros, Galería, Lista VIP)
  // --------------------------------------------------------------------------
  function renderCommunityStrip() {
    if (document.getElementById('exp-community-strip')) return;
    const strip = document.createElement('section');
    strip.id = 'exp-community-strip';
    strip.innerHTML = `
      <button type="button" class="exp-comm-card" id="exp-open-porra">
        <div class="exp-comm-icon"><i class="fas fa-trophy"></i></div>
        <div>
          <div class="exp-comm-title">Porra de Finales</div>
          <div class="exp-comm-sub">Acierta ganadores y sube al ranking</div>
        </div>
      </button>
      <button type="button" class="exp-comm-card" id="exp-open-story-hub">
        <div class="exp-comm-icon" style="background:rgba(245,158,11,0.16);color:#f59e0b;"><i class="fab fa-instagram"></i></div>
        <div>
          <div class="exp-comm-title">Crear Story 9:16</div>
          <div class="exp-comm-sub">Comparte tu partido y logros en 1 clic</div>
        </div>
      </button>
      <button type="button" class="exp-comm-card" id="exp-open-gallery">
        <div class="exp-comm-icon" style="background:rgba(6,182,212,0.16);color:#06b6d4;"><i class="fas fa-camera-retro"></i></div>
        <div>
          <div class="exp-comm-title">Galería de Fotos</div>
          <div class="exp-comm-sub">Fotos oficiales del torneo</div>
        </div>
      </button>
      <button type="button" class="exp-comm-card" id="exp-open-vip">
        <div class="exp-comm-icon" style="background:rgba(168,85,247,0.16);color:#c084fc;"><i class="fas fa-star"></i></div>
        <div>
          <div class="exp-comm-title">Lista VIP Próximo Torneo</div>
          <div class="exp-comm-sub">Enteráte antes que nadie</div>
        </div>
      </button>
    `;
    const dock = document.getElementById('exp-next-match-dock');
    if (dock && dock.parentNode) {
      dock.parentNode.insertBefore(strip, dock.nextSibling);
    } else {
      document.body.appendChild(strip);
    }

    strip.querySelector('#exp-open-porra').addEventListener('click', openPorraModal);
    strip.querySelector('#exp-open-story-hub').addEventListener('click', () => {
      const myTeam = getMyTeam();
      generateStoryPng({ myTeam: myTeam || 'SomosPadel BCN', match: findNextMatchForTeam(myTeam), badges: computeTeamBadges(myTeam) });
    });
    strip.querySelector('#exp-open-gallery').addEventListener('click', () => {
      if (galleryUrl) {
        window.open(galleryUrl, '_blank', 'noopener');
      } else {
        notifyToast('La galería oficial de fotos se publicará al finalizar la jornada.', 'info');
      }
    });
    strip.querySelector('#exp-open-vip').addEventListener('click', openVipModal);
  }

  // --------------------------------------------------------------------------
  // 6. MODALS (Team Picker, Quick Score Report, Porra, VIP)
  // --------------------------------------------------------------------------
  function openModal(title, bodyHtml) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'exp-modal-backdrop';
    backdrop.id = 'exp-modal-backdrop';
    backdrop.innerHTML = `
      <div class="exp-modal">
        <div class="exp-modal-header">
          <h3>${title}</h3>
          <button type="button" class="exp-call-close" id="exp-modal-close">&times;</button>
        </div>
        <div id="exp-modal-body">${bodyHtml}</div>
      </div>
    `;
    backdrop.addEventListener('click', e => { if (e.target === backdrop) closeModal(); });
    backdrop.querySelector('#exp-modal-close').addEventListener('click', closeModal);
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function closeModal() {
    const existing = document.getElementById('exp-modal-backdrop');
    if (existing) existing.remove();
  }

  function openTeamPickerModal() {
    const teams = getAllTeams();
    const current = getMyTeam();
    const modal = openModal('Elegir mi pareja', `
      <div class="exp-field">
        <label>Busca o selecciona tu pareja</label>
        <select class="exp-select" id="exp-team-select">
          <option value="">-- Ninguna --</option>
          ${teams.map(t => `<option value="${escapeHtml(t)}" ${t === current ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
        </select>
      </div>
      <div class="exp-field">
        <label>O escribe tu nombre/pareja manualmente</label>
        <input class="exp-input" id="exp-team-custom" value="${escapeHtml(current)}" placeholder="Ej: Alex / Marc">
      </div>
      <button type="button" class="exp-btn exp-btn-primary" style="width:100%;justify-content:center;" id="exp-save-team-btn">
        Guardar mi pareja
      </button>
    `);
    modal.querySelector('#exp-team-select').addEventListener('change', e => {
      modal.querySelector('#exp-team-custom').value = e.target.value;
    });
    modal.querySelector('#exp-save-team-btn').addEventListener('click', () => {
      const val = modal.querySelector('#exp-team-custom').value.trim();
      setMyTeam(val);
      closeModal();
      notifyToast(val ? `Pareja fijada: ${val}` : 'Pareja desactivada', 'success');
    });
  }

  function openScoreReportModal(match, myTeam) {
    const teamA = match ? (match.teamA || match.team1 || match.pair1 || myTeam) : (myTeam || 'Pareja A');
    const teamB = match ? (match.teamB || match.team2 || match.pair2 || 'Rival') : 'Pareja B';
    const matchId = match ? (match.id || `${teamA}_vs_${teamB}`) : `manual_${Date.now()}`;
    const court = match ? (match.court || match.pista || '') : '';

    const modal = openModal('Enviar resultado a mesa de control', `
      <p style="font-size:0.82rem;color:#94a3b8;margin-top:0;">
        Tu resultado llegará a mesa de control para validarlo en 1 clic.
      </p>
      <div class="exp-field">
        <label>Partido</label>
        <input class="exp-input" id="exp-rep-match" value="${escapeHtml(teamA)} vs ${escapeHtml(teamB)}">
      </div>
      <div class="exp-field">
        <label>Marcador (ej: 6-3 6-4 o 9-7)</label>
        <input class="exp-input" id="exp-rep-score" placeholder="6-4 6-3" required>
      </div>
      <div class="exp-field">
        <label>Tu nombre</label>
        <input class="exp-input" id="exp-rep-by" value="${escapeHtml(myTeam || '')}" placeholder="Ej: Alex">
      </div>
      <button type="button" class="exp-btn exp-btn-primary" style="width:100%;justify-content:center;" id="exp-send-score-btn">
        <i class="fas fa-paper-plane"></i> Enviar para validación
      </button>
    `);

    modal.querySelector('#exp-send-score-btn').addEventListener('click', () => {
      const score = modal.querySelector('#exp-rep-score').value.trim();
      const submittedBy = modal.querySelector('#exp-rep-by').value.trim() || 'Jugador';
      const matchLabel = modal.querySelector('#exp-rep-match').value.trim();
      if (!score) { notifyToast('Introduce el marcador antes de enviar.', 'warning'); return; }
      const db = getDb();
      if (!db) { notifyToast('Sin conexión con Firebase.', 'error'); return; }
      db.ref('pending_scores').push({
        matchId: String(matchId),
        matchLabel,
        teamA,
        teamB,
        court,
        score,
        submittedBy,
        ts: Date.now()
      }).then(() => {
        closeModal();
        notifyToast('¡Resultado enviado! Mesa de control lo validará en segundos.', 'success');
      }).catch(() => notifyToast('No se pudo enviar el resultado. Reintenta.', 'error'));
    });
  }

  function openPorraModal() {
    const teams = getAllTeams();
    const savedName = localStorage.getItem(STORAGE_PRED_NAME) || getMyTeam() || '';
    const modal = openModal('🏆 Porra Oficial del Torneo', `
      <p style="font-size:0.82rem;color:#94a3b8;margin-top:0;">
        Elige quién crees que ganará el torneo y entra en el ranking de la Porra.
      </p>
      <div class="exp-field">
        <label>Tu nombre / apodo</label>
        <input class="exp-input" id="exp-porra-name" value="${escapeHtml(savedName)}" placeholder="Ej: Alex">
      </div>
      <div class="exp-field">
        <label>Tu apuesta a Campeón</label>
        <select class="exp-select" id="exp-porra-champ">
          <option value="">-- Elige pareja campeona --</option>
          ${teams.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="exp-btn exp-btn-gold" style="width:100%;justify-content:center;margin-bottom:14px;" id="exp-porra-submit">
        Guardar mi pronóstico
      </button>
      <div style="font-size:0.8rem;font-weight:800;color:#cbd5e1;margin-bottom:8px;">Últimas apuestas</div>
      <div id="exp-porra-list" style="font-size:0.82rem;color:#94a3b8;">Cargando ranking...</div>
    `);

    const db = getDb();
    if (db) {
      db.ref('predictions').limitToLast(15).once('value').then(snap => {
        const listEl = modal.querySelector('#exp-porra-list');
        if (!listEl) return;
        const val = snap.val();
        if (!val) { listEl.textContent = 'Sé el primero en hacer tu pronóstico.'; return; }
        const items = Object.values(val).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        listEl.innerHTML = items.map(p => `
          <div class="exp-list-row">
            <strong>${escapeHtml(p.name)}</strong>
            <span style="color:#fde68a;">🏆 ${escapeHtml((p.picks && p.picks.champion) || '')}</span>
          </div>
        `).join('');
      });
    }

    modal.querySelector('#exp-porra-submit').addEventListener('click', () => {
      const name = modal.querySelector('#exp-porra-name').value.trim();
      const champion = modal.querySelector('#exp-porra-champ').value.trim();
      if (!name || !champion) { notifyToast('Completa tu nombre y tu pareja campeona.', 'warning'); return; }
      localStorage.setItem(STORAGE_PRED_NAME, name);
      if (!db) { notifyToast('Sin conexión con Firebase.', 'error'); return; }
      db.ref('predictions').push({
        name,
        picks: { champion },
        ts: Date.now()
      }).then(() => {
        closeModal();
        notifyToast('¡Pronóstico guardado en la Porra!', 'success');
      }).catch(() => notifyToast('Error al guardar tu pronóstico.', 'error'));
    });
  }

  function openVipModal() {
    const modal = openModal('⭐ Lista VIP · Próximo Torneo', `
      <p style="font-size:0.82rem;color:#94a3b8;margin-top:0;">
        Déjanos tu WhatsApp o email y te avisaremos 24h antes de abrir inscripciones del próximo Torneo SomosPadel BCN.
      </p>
      <div class="exp-field">
        <label>Nombre</label>
        <input class="exp-input" id="exp-vip-name" value="${escapeHtml(getMyTeam())}" placeholder="Tu nombre">
      </div>
      <div class="exp-field">
        <label>WhatsApp o Email</label>
        <input class="exp-input" id="exp-vip-contact" placeholder="+34 600 000 000 / email@...">
      </div>
      <div class="exp-field">
        <label>Categoría habitual</label>
        <select class="exp-select" id="exp-vip-cat">
          <option value="Masculina">Masculina</option>
          <option value="Femenina">Femenina</option>
          <option value="Mixta">Mixta</option>
        </select>
      </div>
      <button type="button" class="exp-btn exp-btn-cyan" style="width:100%;justify-content:center;" id="exp-vip-submit">
        Apuntarme a la Lista VIP
      </button>
    `);

    modal.querySelector('#exp-vip-submit').addEventListener('click', () => {
      const name = modal.querySelector('#exp-vip-name').value.trim();
      const contact = modal.querySelector('#exp-vip-contact').value.trim();
      const category = modal.querySelector('#exp-vip-cat').value;
      if (!name || !contact) { notifyToast('Introduce tu nombre y WhatsApp/email.', 'warning'); return; }
      const db = getDb();
      if (!db) { notifyToast('Sin conexión con Firebase.', 'error'); return; }
      db.ref('vip_leads').push({ name, contact, category, ts: Date.now() })
        .then(() => {
          closeModal();
          notifyToast('¡Apuntado! Te avisaremos antes que nadie.', 'success');
        })
        .catch(() => notifyToast('No se pudo guardar. Inténtalo de nuevo.', 'error'));
    });
  }

  // --------------------------------------------------------------------------
  // 7. 1-CLICK INSTAGRAM STORY 9:16 PNG GENERATOR (1080x1920)
  // --------------------------------------------------------------------------
  function generateStoryPng({ myTeam, match, badges }) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.5, '#13203b');
    grad.addColorStop(1, '#05080f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Accent glow circles
    ctx.fillStyle = 'rgba(132, 204, 22, 0.14)';
    ctx.beginPath(); ctx.arc(920, 260, 340, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.beginPath(); ctx.arc(160, 1620, 360, 0, Math.PI * 2); ctx.fill();

    // Header
    ctx.fillStyle = '#84cc16';
    ctx.font = '800 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TORNEO OFICIAL', 540, 210);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 76px system-ui, -apple-system, sans-serif';
    ctx.fillText('SOMOSPADEL BCN', 540, 300);

    // Main Card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 5;
    roundRect(ctx, 90, 440, 900, 860, 44, true, true);

    const teamA = match ? (match.teamA || match.team1 || match.pair1 || myTeam) : (myTeam || 'SomosPadel BCN');
    const teamB = match ? (match.teamB || match.team2 || match.pair2 || 'En pista') : '¡Nos vemos en pista!';
    const score = match ? (match.score || match.result || '') : '';
    const court = match ? (match.court || match.pista || '') : '';
    const time = match ? (match.time || match.hora || '') : '';

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(score ? 'RESULTADO OFICIAL' : 'PRÓXIMO PARTIDO', 540, 540);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(teamA).slice(0, 24), 540, 680);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 42px system-ui, -apple-system, sans-serif';
    ctx.fillText('VS', 540, 770);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(teamB).slice(0, 24), 540, 865);

    if (score) {
      ctx.fillStyle = '#84cc16';
      ctx.font = '900 96px system-ui, -apple-system, sans-serif';
      ctx.fillText(score, 540, 1020);
    } else if (court || time) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 50px system-ui, -apple-system, sans-serif';
      ctx.fillText(`PISTA ${court || '-'}  ·  ${time || ''}`, 540, 1010);
    }

    if (badges && badges.length) {
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 36px system-ui, -apple-system, sans-serif';
      ctx.fillText(badges.slice(0, 3).join('   '), 540, 1170);
    }

    // Footer & Sponsor strip
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('Sigue el torneo en directo · @somospadelbcn', 540, 1680);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('PATROCINADO POR LA DORMILONA & PARTNERS', 540, 1750);

    canvas.toBlob(blob => {
      if (!blob) return;
      const file = new File([blob], 'somospadel-story.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Torneo SomosPadel BCN' }).catch(() => downloadBlob(blob));
      } else {
        downloadBlob(blob);
      }
      notifyToast('Story 9:16 lista para compartir en Instagram.', 'success');
    }, 'image/png');
  }

  function downloadBlob(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'somospadel-bcn-story.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // --------------------------------------------------------------------------
  // 8. SPONSOR METRICS TRACKER (Impressions & Clicks)
  // --------------------------------------------------------------------------
  function trackSponsorMetric(sponsorId, sponsorName, field) {
    const db = getDb();
    if (!db || !sponsorId) return;
    const safeId = String(sponsorId).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const ref = db.ref(`sponsor_metrics/${safeId}`);
    ref.child('name').set(sponsorName || sponsorId).catch(() => {});
    ref.child(field).transaction(curr => (curr || 0) + 1).catch(() => {});
  }

  function initSponsorTracker() {
    const selectors = '[data-sponsor], .sponsor-card, .dormilona-banner, #dormilona-shop-btn';
    const seen = new Set();

    function scan() {
      document.querySelectorAll(selectors).forEach((el, idx) => {
        if (el.dataset.expTracked) return;
        el.dataset.expTracked = '1';
        const name = el.dataset.sponsor || el.getAttribute('aria-label') || (el.id === 'dormilona-shop-btn' ? 'La Dormilona Shop' : `Sponsor ${idx + 1}`);
        const id = el.dataset.sponsorId || name;
        if (!seen.has(id)) {
          seen.add(id);
          trackSponsorMetric(id, name, 'impressions');
        }
        el.addEventListener('click', () => trackSponsorMetric(id, name, 'clicks'));
      });
    }
    setTimeout(scan, 2500);
    setInterval(scan, 10000);
  }

  // --------------------------------------------------------------------------
  // INIT
  // --------------------------------------------------------------------------
  function boot() {
    initOfflineMonitor();
    initCourtCallListener();
    initSponsorTracker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 600));
  } else {
    setTimeout(boot, 600);
  }
})();
