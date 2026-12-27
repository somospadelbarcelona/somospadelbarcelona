/**
 * SOMOSPADEL BCN - Centro de Seguridad, Puntos de Control por Etapas,
 * Modo Solo Lectura (Candado) y Registro de Actividad (Audit Log)
 */
(function () {
    'use strict';

    const VAULT_LOCAL_KEY = 'somospadel_vault_snapshots_v1';
    const AUDIT_LOCAL_KEY = 'somospadel_audit_log_v1';
    const READONLY_KEY = 'somospadel_admin_readonly_v1';
    const MAX_SNAPSHOTS = 20;
    const MAX_AUDIT_LOGS = 100;

    let cachedSnapshots = [];
    let cachedAuditLogs = [];
    let isReadOnlyMode = false;
    let activeVaultTab = 'snapshots';

    function getEventRoot() {
        return typeof FIREBASE_EVENT_ROOT !== 'undefined'
            ? FIREBASE_EVENT_ROOT
            : 'presence/online/__evento_navidad_2026';
    }

    function getCurrentAdminName() {
        try {
            if (window.auth && window.auth.currentUser && window.auth.currentUser.email) {
                return window.auth.currentUser.email.split('@')[0];
            }
            return localStorage.getItem('somospadel_admin_user') || 'ADMIN';
        } catch (_) {
            return 'ADMIN';
        }
    }

    function safeEscape(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatDateTime(ts) {
        try {
            const d = new Date(ts);
            return d.toLocaleString('es-ES', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        } catch (_) {
            return '';
        }
    }

    function computeTournamentStats(data) {
        const matches = (data && Array.isArray(data.matches)) ? data.matches : [];
        let finished = 0;
        let live = 0;
        let pending = 0;
        for (let i = 0; i < matches.length; i++) {
            const st = matches[i].status;
            if (st === 'finished') finished++;
            else if (st === 'live') live++;
            else pending++;
        }
        return {
            total: matches.length,
            finished,
            live,
            pending
        };
    }

    // =========================================================================
    // 1. MODO SOLO LECTURA (CANDADO DE SEGURIDAD)
    // =========================================================================
    function loadReadOnlyState() {
        try {
            isReadOnlyMode = localStorage.getItem(READONLY_KEY) === '1';
        } catch (_) {
            isReadOnlyMode = false;
        }
        applyReadOnlyUI();
    }

    function applyReadOnlyUI() {
        document.body.classList.toggle('admin-readonly-mode', isReadOnlyMode);

        const hdrBtn = document.getElementById('btn-admin-readonly');
        if (hdrBtn) {
            if (isReadOnlyMode) {
                hdrBtn.classList.add('is-locked');
                hdrBtn.innerHTML = '<i class="fas fa-lock"></i> Bloqueado';
                hdrBtn.title = 'Modo Solo Lectura ACTIVO. Pulsa para desbloquear la edición.';
            } else {
                hdrBtn.classList.remove('is-locked');
                hdrBtn.innerHTML = '<i class="fas fa-lock-open"></i>';
                hdrBtn.title = 'Activar modo Solo Lectura (evita toques accidentales)';
            }
        }

        const banner = document.getElementById('admin-readonly-banner');
        if (banner) {
            banner.style.display = isReadOnlyMode ? 'flex' : 'none';
        }

        const modalToggle = document.getElementById('vault-readonly-toggle');
        if (modalToggle) {
            modalToggle.checked = isReadOnlyMode;
        }
    }

    window.isAdminReadOnly = function isAdminReadOnly() {
        return isReadOnlyMode;
    };

    window.toggleAdminReadOnly = function toggleAdminReadOnly(forceState) {
        isReadOnlyMode = typeof forceState === 'boolean' ? forceState : !isReadOnlyMode;
        try {
            localStorage.setItem(READONLY_KEY, isReadOnlyMode ? '1' : '0');
        } catch (_) {}
        applyReadOnlyUI();
        if (typeof showToast === 'function') {
            showToast(
                isReadOnlyMode
                    ? '🔒 Modo Solo Lectura activado (edición protegida)'
                    : '🔓 Edición desbloqueada',
                isReadOnlyMode ? 'warning' : 'success',
                2500
            );
        }
        window.recordAdminAudit(
            isReadOnlyMode ? 'lock' : 'unlock',
            isReadOnlyMode ? 'Activado modo Solo Lectura' : 'Desactivado modo Solo Lectura'
        );
    };

    // =========================================================================
    // 2. REGISTRO DE ACTIVIDAD (AUDIT LOG)
    // =========================================================================
    function loadLocalAuditLogs() {
        try {
            const raw = localStorage.getItem(AUDIT_LOCAL_KEY);
            cachedAuditLogs = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(cachedAuditLogs)) cachedAuditLogs = [];
        } catch (_) {
            cachedAuditLogs = [];
        }
    }

    function saveLocalAuditLogs() {
        try {
            localStorage.setItem(AUDIT_LOCAL_KEY, JSON.stringify(cachedAuditLogs.slice(0, MAX_AUDIT_LOGS)));
        } catch (_) {}
    }

    window.recordAdminAudit = function recordAdminAudit(type, message) {
        const entry = {
            id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            ts: Date.now(),
            type: type || 'info',
            message: String(message || ''),
            author: getCurrentAdminName()
        };
        cachedAuditLogs.unshift(entry);
        if (cachedAuditLogs.length > MAX_AUDIT_LOGS) {
            cachedAuditLogs = cachedAuditLogs.slice(0, MAX_AUDIT_LOGS);
        }
        saveLocalAuditLogs();

        // Guardar también en Firebase si está activo (sin bloquear la UI)
        if (window.isFirebaseActive && window.db) {
            try {
                window.db.ref(`${getEventRoot()}/audit_log/${entry.id}`).set(entry).catch(() => {});
            } catch (_) {}
        }

        if (activeVaultTab === 'audit' && isVaultModalOpen()) {
            renderVaultModalContent();
        }
    };

    // =========================================================================
    // 3. PUNTOS DE CONTROL POR ETAPAS (SNAPSHOTS: NUBE + LOCAL)
    // =========================================================================
    function loadLocalSnapshots() {
        try {
            const raw = localStorage.getItem(VAULT_LOCAL_KEY);
            cachedSnapshots = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(cachedSnapshots)) cachedSnapshots = [];
        } catch (_) {
            cachedSnapshots = [];
        }
    }

    function saveLocalSnapshots() {
        try {
            // Ordenar más reciente primero y limitar a MAX_SNAPSHOTS
            cachedSnapshots.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            if (cachedSnapshots.length > MAX_SNAPSHOTS) {
                cachedSnapshots = cachedSnapshots.slice(0, MAX_SNAPSHOTS);
            }
            localStorage.setItem(VAULT_LOCAL_KEY, JSON.stringify(cachedSnapshots));
        } catch (err) {
            // Si localStorage se llena, recortar a los últimos 8
            try {
                cachedSnapshots = cachedSnapshots.slice(0, 8);
                localStorage.setItem(VAULT_LOCAL_KEY, JSON.stringify(cachedSnapshots));
            } catch (_) {}
        }
    }

    function syncSnapshotsFromCloud() {
        if (!window.isFirebaseActive || !window.db) return Promise.resolve();
        return window.db.ref(`${getEventRoot()}/snapshots`).once('value').then(snap => {
            const val = snap.val();
            if (!val || typeof val !== 'object') return;
            const cloudList = Object.values(val).filter(item => item && item.id && item.data);
            const map = new Map();
            cachedSnapshots.forEach(s => map.set(s.id, s));
            cloudList.forEach(s => map.set(s.id, s));
            cachedSnapshots = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            saveLocalSnapshots();
            updateVaultBadge();
            if (isVaultModalOpen()) renderVaultModalContent();
        }).catch(() => {});
    }

    function updateVaultBadge() {
        const badge = document.getElementById('vault-count-badge');
        if (badge) {
            badge.textContent = cachedSnapshots.length > 0 ? String(cachedSnapshots.length) : '';
            badge.style.display = cachedSnapshots.length > 0 ? 'inline-flex' : 'none';
        }
    }

    window.createTournamentCheckpoint = function createTournamentCheckpoint(name, stage, options) {
        const opts = options || {};
        if (typeof tournamentData === 'undefined' || !tournamentData || !Array.isArray(tournamentData.matches)) {
            if (!opts.silent && typeof showToast === 'function') {
                showToast('No hay datos de torneo cargados para guardar', 'error', 3000);
            }
            return Promise.resolve(null);
        }

        const cleanStage = (stage || 'Etapa').trim();
        const cleanName = (name || `${cleanStage} (${formatDateTime(Date.now())})`).trim();
        const clonedData = JSON.parse(JSON.stringify(tournamentData));
        const stats = computeTournamentStats(clonedData);

        const snapshot = {
            id: 'snap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            name: cleanName,
            stage: cleanStage,
            isAuto: Boolean(opts.isAuto),
            createdAt: Date.now(),
            author: getCurrentAdminName(),
            stats: stats,
            data: clonedData
        };

        cachedSnapshots.unshift(snapshot);
        saveLocalSnapshots();
        updateVaultBadge();

        window.recordAdminAudit(
            opts.isAuto ? 'auto_backup' : 'checkpoint',
            `Etapa guardada: "${cleanName}" (${stats.finished}/${stats.total} fin.)`
        );

        let cloudPromise = Promise.resolve();
        if (window.isFirebaseActive && window.db) {
            cloudPromise = window.db.ref(`${getEventRoot()}/snapshots/${snapshot.id}`).set(snapshot).catch(() => {});
        }

        return cloudPromise.then(() => {
            if (!opts.silent && typeof showToast === 'function') {
                showToast(`✅ Punto de control guardado: "${cleanName}"`, 'success', 3200);
            }
            if (isVaultModalOpen()) renderVaultModalContent();
            return snapshot;
        });
    };

    window.createAutoCheckpoint = function createAutoCheckpoint(reason) {
        return window.createTournamentCheckpoint(
            `Auto-backup: ${reason}`,
            'Auto-Backup',
            { isAuto: true, silent: true }
        );
    };

    window.restoreTournamentCheckpoint = function restoreTournamentCheckpoint(snapId) {
        const target = cachedSnapshots.find(s => s.id === snapId);
        if (!target || !target.data || !Array.isArray(target.data.matches)) {
            if (typeof showToast === 'function') showToast('Copia no encontrada o inválida', 'error', 3000);
            return;
        }

        const msg = `¿Restaurar el torneo al punto de control:\n\n` +
            `📌 ${target.name}\n` +
            `🏷️ Etapa: ${target.stage}\n` +
            `🕒 Guardado: ${formatDateTime(target.createdAt)}\n` +
            `🎾 Partidos: ${target.stats ? target.stats.finished + '/' + target.stats.total + ' finalizados' : target.data.matches.length}\n\n` +
            `Se creará primero una copia automática del estado actual por seguridad.`;

        if (!confirm(msg)) return;

        // Guardar estado actual antes de sobrescribir
        window.createAutoCheckpoint(`Antes de restaurar "${target.name}"`).then(() => {
            tournamentData = JSON.parse(JSON.stringify(target.data));
            localStorage.setItem('tournamentData', JSON.stringify(tournamentData));

            const finishRestore = () => {
                window.recordAdminAudit('restore', `Torneo restaurado a "${target.name}"`);
                if (typeof showToast === 'function') {
                    showToast(`♻️ Torneo restaurado a "${target.name}"`, 'success', 4000);
                }
                if (typeof refreshAdminView === 'function') refreshAdminView();
                closeAdminVaultModal();
            };

            if (typeof saveState === 'function') {
                saveState().then(finishRestore).catch(finishRestore);
            } else {
                finishRestore();
            }
        });
    };

    window.downloadCheckpointJson = function downloadCheckpointJson(snapId) {
        const target = cachedSnapshots.find(s => s.id === snapId);
        if (!target) return;
        try {
            const payload = {
                exportedAt: new Date().toISOString(),
                checkpoint: {
                    name: target.name,
                    stage: target.stage,
                    createdAt: target.createdAt,
                    stats: target.stats
                },
                tournamentData: target.data
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const slug = target.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
            a.href = url;
            a.download = `somospadel-etapa-${slug}.json`;
            a.click();
            URL.revokeObjectURL(url);
            if (typeof showToast === 'function') showToast('JSON de etapa descargado', 'success', 2500);
        } catch (_) {
            if (typeof showToast === 'function') showToast('Error al descargar JSON', 'error', 3000);
        }
    };

    window.deleteTournamentCheckpoint = function deleteTournamentCheckpoint(snapId) {
        const target = cachedSnapshots.find(s => s.id === snapId);
        if (!target) return;
        if (!confirm(`¿Eliminar la copia "${target.name}"?`)) return;

        cachedSnapshots = cachedSnapshots.filter(s => s.id !== snapId);
        saveLocalSnapshots();
        updateVaultBadge();

        if (window.isFirebaseActive && window.db) {
            window.db.ref(`${getEventRoot()}/snapshots/${snapId}`).remove().catch(() => {});
        }
        window.recordAdminAudit('delete', `Copia eliminada: "${target.name}"`);
        renderVaultModalContent();
    };

    // =========================================================================
    // 4. INTERFAZ DEL MODAL: CENTRO DE SEGURIDAD Y ETAPAS
    // =========================================================================
    function isVaultModalOpen() {
        const modal = document.getElementById('admin-vault-modal');
        return Boolean(modal && modal.classList.contains('open'));
    }

    window.openAdminVaultModal = function openAdminVaultModal(initialTab) {
        if (initialTab) activeVaultTab = initialTab;
        const modal = document.getElementById('admin-vault-modal');
        if (!modal) return;
        modal.classList.add('open');
        syncSnapshotsFromCloud();
        renderVaultModalContent();
    };

    window.closeAdminVaultModal = function closeAdminVaultModal() {
        const modal = document.getElementById('admin-vault-modal');
        if (modal) modal.classList.remove('open');
    };

    window.setVaultTab = function setVaultTab(tab) {
        activeVaultTab = tab;
        renderVaultModalContent();
    };

    window.handleSaveStageForm = function handleSaveStageForm(e) {
        if (e) e.preventDefault();
        const nameInput = document.getElementById('vault-stage-name');
        const stageSelect = document.getElementById('vault-stage-type');
        const stage = stageSelect ? stageSelect.value : 'Fase de Grupos';
        const name = nameInput && nameInput.value.trim()
            ? nameInput.value.trim()
            : `${stage} · ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;

        window.createTournamentCheckpoint(name, stage).then(() => {
            if (nameInput) nameInput.value = '';
        });
    };

    function renderVaultModalContent() {
        const tabs = document.querySelectorAll('.vault-tab-btn');
        tabs.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === activeVaultTab);
        });

        const body = document.getElementById('vault-modal-body');
        if (!body) return;

        if (activeVaultTab === 'snapshots') {
            const currentStats = computeTournamentStats(typeof tournamentData !== 'undefined' ? tournamentData : null);
            const cloudLabel = (window.isFirebaseActive && window.db)
                ? '<span class="vault-pill vault-pill-ok"><i class="fas fa-cloud"></i> Nube + Local</span>'
                : '<span class="vault-pill vault-pill-warn"><i class="fas fa-hdd"></i> Solo Local</span>';

            let listHtml = '';
            if (cachedSnapshots.length === 0) {
                listHtml = `
                    <div class="vault-empty">
                        <i class="fas fa-shield-alt"></i>
                        <p>Todavía no has guardado ninguna etapa.</p>
                        <small>Crea tu primer Punto de Control arriba antes de empezar o al cerrar una fase.</small>
                    </div>
                `;
            } else {
                listHtml = cachedSnapshots.map(s => {
                    const st = s.stats || { total: 0, finished: 0, live: 0 };
                    const badgeClass = s.isAuto ? 'vault-stage-auto' : 'vault-stage-manual';
                    return `
                        <div class="vault-snap-card">
                            <div class="vault-snap-main">
                                <div class="vault-snap-top">
                                    <span class="vault-stage-tag ${badgeClass}">${safeEscape(s.stage || 'Etapa')}</span>
                                    <span class="vault-snap-date">${formatDateTime(s.createdAt)}</span>
                                </div>
                                <div class="vault-snap-title">${safeEscape(s.name)}</div>
                                <div class="vault-snap-meta">
                                    <span><i class="fas fa-check-circle"></i> ${st.finished}/${st.total} finalizados</span>
                                    ${st.live > 0 ? `<span><i class="fas fa-play-circle"></i> ${st.live} en juego</span>` : ''}
                                    <span><i class="fas fa-user"></i> ${safeEscape(s.author || 'ADMIN')}</span>
                                </div>
                            </div>
                            <div class="vault-snap-actions">
                                <button type="button" class="vault-act-btn vault-act-restore" onclick="restoreTournamentCheckpoint('${safeEscape(s.id)}')" title="Restaurar torneo a esta etapa">
                                    <i class="fas fa-history"></i> Restaurar
                                </button>
                                <button type="button" class="vault-act-btn" onclick="downloadCheckpointJson('${safeEscape(s.id)}')" title="Descargar archivo JSON">
                                    <i class="fas fa-download"></i>
                                </button>
                                <button type="button" class="vault-act-btn vault-act-del" onclick="deleteTournamentCheckpoint('${safeEscape(s.id)}')" title="Eliminar copia">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            body.innerHTML = `
                <form class="vault-create-box" onsubmit="handleSaveStageForm(event)">
                    <div class="vault-create-header">
                        <strong><i class="fas fa-bookmark"></i> Guardar Punto de Control ahora</strong>
                        ${cloudLabel}
                    </div>
                    <div class="vault-create-summary">
                        Estado actual: <b>${currentStats.finished}/${currentStats.total}</b> partidos finalizados · <b>${currentStats.live}</b> en juego
                    </div>
                    <div class="vault-form-row">
                        <select id="vault-stage-type" class="vault-input vault-select">
                            <option value="Inicio Torneo">Inicio Torneo</option>
                            <option value="Fase de Grupos" selected>Fase de Grupos</option>
                            <option value="Fin de Grupos">Fin de Grupos</option>
                            <option value="Cuartos / Playoffs">Cuartos / Playoffs</option>
                            <option value="Semifinales">Semifinales</option>
                            <option value="Finales">Finales</option>
                            <option value="Cierre Torneo">Cierre Torneo</option>
                        </select>
                        <input type="text" id="vault-stage-name" class="vault-input" placeholder="Ej: Antes de Semis, Ronda 15:00..." maxlength="60">
                        <button type="submit" class="vault-save-btn">
                            <i class="fas fa-save"></i> Guardar Etapa
                        </button>
                    </div>
                </form>

                <div class="vault-list-header">
                    <span>Copias guardadas (${cachedSnapshots.length}/${MAX_SNAPSHOTS})</span>
                    <small>Auto-backup activado antes de acciones críticas</small>
                </div>
                <div class="vault-snap-list">${listHtml}</div>
            `;
        } else if (activeVaultTab === 'audit') {
            if (cachedAuditLogs.length === 0) {
                body.innerHTML = `
                    <div class="vault-empty">
                        <i class="fas fa-clipboard-list"></i>
                        <p>Aún no hay actividad registrada en esta sesión.</p>
                    </div>
                `;
            } else {
                const iconMap = {
                    score: 'fa-tennis-ball',
                    status: 'fa-flag-checkered',
                    checkpoint: 'fa-bookmark',
                    auto_backup: 'fa-shield-alt',
                    restore: 'fa-history',
                    lock: 'fa-lock',
                    unlock: 'fa-lock-open',
                    danger: 'fa-exclamation-triangle'
                };
                body.innerHTML = `
                    <div class="vault-audit-list">
                        ${cachedAuditLogs.map(log => `
                            <div class="vault-audit-item">
                                <span class="vault-audit-icon"><i class="fas ${iconMap[log.type] || 'fa-circle'}"></i></span>
                                <div class="vault-audit-text">
                                    <div>${safeEscape(log.message)}</div>
                                    <small>${formatDateTime(log.ts)} · ${safeEscape(log.author || 'ADMIN')}</small>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        } else if (activeVaultTab === 'security') {
            const hasGoogleAuth = Boolean(window.auth && window.auth.currentUser);
            body.innerHTML = `
                <div class="vault-sec-grid">
                    <div class="vault-sec-card">
                        <div class="vault-sec-row">
                            <div>
                                <strong><i class="fas fa-lock"></i> Modo Solo Lectura (Candado)</strong>
                                <p>Bloquea los botones de marcador y estado para consultar el panel en el móvil sin riesgo de toques accidentales.</p>
                            </div>
                            <label class="vault-switch">
                                <input type="checkbox" id="vault-readonly-toggle" ${isReadOnlyMode ? 'checked' : ''} onchange="toggleAdminReadOnly(this.checked)">
                                <span class="vault-slider"></span>
                            </label>
                        </div>
                    </div>

                    <div class="vault-sec-card">
                        <div class="vault-sec-row">
                            <div>
                                <strong><i class="fas fa-user-shield"></i> Sesión en la Nube (Firebase Auth)</strong>
                                <p>${hasGoogleAuth
                                    ? `Conectado como <b>${safeEscape(window.auth.currentUser.email || 'Admin')}</b>. Escritura autenticada lista.`
                                    : 'Acceso local activo. Si activas reglas estrictas en Firebase, inicia sesión con Google.'}</p>
                            </div>
                            <span class="vault-pill ${hasGoogleAuth ? 'vault-pill-ok' : 'vault-pill-warn'}">
                                ${hasGoogleAuth ? 'Autenticado' : 'Local'}
                            </span>
                        </div>
                    </div>

                    <div class="vault-sec-card">
                        <strong><i class="fas fa-file-export"></i> Plan B Offline (Archivos)</strong>
                        <p>Descarga o restaura copias completas en tu dispositivo por si te quedas sin conexión.</p>
                        <div class="vault-sec-actions">
                            <button type="button" class="vault-act-btn" onclick="exportJsonBackup()">
                                <i class="fas fa-shield-alt"></i> Descargar JSON
                            </button>
                            <button type="button" class="vault-act-btn" onclick="exportBackup()">
                                <i class="fas fa-file-excel"></i> Exportar Excel
                            </button>
                            <button type="button" class="vault-act-btn" onclick="document.getElementById('jsonBackupInput').click()">
                                <i class="fas fa-upload"></i> Restaurar JSON
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    // Inicialización al cargar DOM
    document.addEventListener('DOMContentLoaded', () => {
        loadReadOnlyState();
        loadLocalSnapshots();
        loadLocalAuditLogs();
        updateVaultBadge();

        // Sincronizar copias desde Firebase tras un breve margen para que Firebase inicialice
        setTimeout(() => {
            syncSnapshotsFromCloud();
        }, 1200);
    });
})();
