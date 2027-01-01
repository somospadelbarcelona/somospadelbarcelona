/* =========================================================
   ADMIN RESCUE — PLAN DE RESCATE Y CONTINGENCIA OFFLINE
   5º Open SomosPádel BCN
   ========================================================= */

(function () {
    'use strict';

    function escapeHtmlRescue(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getTournamentLiveStats() {
        const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches))
            ? tournamentData.matches
            : [];
        const groupMatches = matches.filter(m => !m.stage || m.stage === 'group');
        const playoffMatches = matches.filter(m => m.stage && m.stage !== 'group');
        const finished = matches.filter(m => m.status === 'finished').length;
        const live = matches.filter(m => m.status === 'live' || m.status === 'playing' || m.status === 'in-play').length;
        return {
            total: matches.length,
            groupTotal: groupMatches.length,
            playoffTotal: playoffMatches.length,
            finished,
            live,
            pending: Math.max(0, matches.length - finished - live)
        };
    }

    function downloadCurrentResultsCSV() {
        const matches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches))
            ? tournamentData.matches
            : [];
        if (!matches.length) {
            if (typeof showToast === 'function') showToast('No hay partidos cargados para exportar', 'error');
            return;
        }

        const headers = [
            'ID', 'Categoría', 'Fase', 'Grupo/Ronda', 'Hora', 'Pista',
            'Pareja A', 'Juegos A', 'Juegos B', 'TieBreak', 'Pareja B', 'Estado'
        ];

        const csvEscape = (v) => {
            const s = String(v == null ? '' : v);
            if (/[";\n\r,]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
            return s;
        };

        const rows = [headers.join(';')];
        matches.forEach(m => {
            const fase = (!m.stage || m.stage === 'group') ? 'Grupos' : (m.matchName || m.stage);
            const grp = m.group ? ('Grupo ' + m.group) : (m.matchName || '');
            rows.push([
                m.id,
                m.category || '',
                fase,
                grp,
                m.time || '',
                m.court || '',
                m.teamA || '',
                m.scoreA != null ? m.scoreA : '',
                m.scoreB != null ? m.scoreB : '',
                m.tiebreakWinner || '',
                m.teamB || '',
                m.status || 'pending'
            ].map(csvEscape).join(';'));
        });

        // BOM UTF-8 para que Excel en español reconozca tildes y separador ';'
        const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
        a.href = url;
        a.download = `RESCATE_RESULTADOS_VIVO_${stamp}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        if (typeof showToast === 'function') {
            showToast('Snapshot CSV descargado con todos los resultados actuales', 'success');
        }
    }

    function downloadFullBackupJSON() {
        if (typeof tournamentData === 'undefined') {
            if (typeof showToast === 'function') showToast('No hay datos del torneo en memoria', 'error');
            return;
        }
        const payload = {
            exportedAt: new Date().toISOString(),
            appVersion: typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'unknown',
            tournamentData: tournamentData
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
        a.href = url;
        a.download = `BACKUP_TORNEO_SOMOSPADEL_${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        if (typeof showToast === 'function') {
            showToast('Copia de seguridad JSON descargada correctamente', 'success');
        }
    }

    function renderAdminRescueSection() {
        const container = document.getElementById('admin-rescue-view');
        if (!container) return;

        const stats = getTournamentLiveStats();

        const playoffReference = [
            { cat: '3ª Masculina', q: '—', s: '16:10 · Pista 5 y 6 (1ºA vs 2ºB / 1ºB vs 2ºA)', f: '16:50 · Pista 2' },
            { cat: '3ª Mixta', q: '—', s: '16:10 · Pista 2 y 3 (1ºA vs 2ºB / 1ºB vs 2ºA)', f: '16:50 · Pista 1' },
            { cat: '4ª Masculina', q: '—', s: '16:50 · Pista 3 y 4 (1ºA vs 2ºB / 1ºB vs 2ºA)', f: '17:20 · Pista 2' },
            { cat: '4ª Femenina', q: '—', s: '16:50 · Pista 5 y 6 (1ºA vs 4ºA / 2ºA vs 3ºA)', f: '17:50 · Pista 3' },
            { cat: '4ª Mixta', q: '16:10 · Pista 1, 4, 7 y 10 (1ºA-2ºD, 1ºB-2ºC, 1ºC-2ºB, 1ºD-2ºA)', s: '17:20 · Pista 3 y 4', f: '17:50 · Pista 2' }
        ];

        container.innerHTML = `
            <div style="max-width: 1100px; margin: 1.1rem auto; padding: 0 1rem; font-family: 'Outfit', sans-serif;">
                <!-- Cabecera -->
                <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #ffffff; border-radius: 16px; padding: 1.4rem 1.6rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: 0 8px 24px rgba(15,23,42,0.14);">
                    <div>
                        <div style="display:inline-flex; align-items:center; gap:0.45rem; background:#ccff00; color:#0f172a; font-weight:900; font-size:0.74rem; padding:0.25rem 0.65rem; border-radius:999px; margin-bottom:0.55rem; letter-spacing:0.04em;">
                            <i class="fas fa-life-ring"></i> PLAN DE CONTINGENCIA OFFLINE
                        </div>
                        <h2 style="margin:0; font-size:1.45rem; font-weight:900; letter-spacing:-0.02em;">Centro de Rescate del Torneo</h2>
                        <p style="margin:0.35rem 0 0; color:#cbd5e1; font-size:0.92rem; max-width:680px;">
                            Descarga el Excel maestro con todas las fórmulas automáticas (clasificaciones, desempates, cruces a eliminatorias, pistas y horarios exactos) para seguir dirigiendo el torneo sin interrupciones si fallase la app o la conexión.
                        </p>
                    </div>
                    <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
                        <div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); border-radius:12px; padding:0.65rem 0.95rem; text-align:center; min-width:92px;">
                            <div style="font-size:1.3rem; font-weight:900; color:#ccff00;">${stats.finished}/${stats.total}</div>
                            <div style="font-size:0.72rem; color:#cbd5e1; font-weight:700;">Finalizados</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); border-radius:12px; padding:0.65rem 0.95rem; text-align:center; min-width:92px;">
                            <div style="font-size:1.3rem; font-weight:900; color:#38bdf8;">${stats.live}</div>
                            <div style="font-size:0.72rem; color:#cbd5e1; font-weight:700;">En Juego</div>
                        </div>
                    </div>
                </div>

                <!-- Grid de acciones principales -->
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;">
                    <!-- Tarjeta 1: Excel Maestro -->
                    <div style="background:#ffffff; border:2px solid #16a34a; border-radius:14px; padding:1.25rem; box-shadow:0 4px 14px rgba(22,163,74,0.08); display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.65rem;">
                                <span style="width:40px; height:40px; border-radius:10px; background:#dcfce7; color:#15803d; display:inline-flex; align-items:center; justify-content:center; font-size:1.25rem;">
                                    <i class="fas fa-file-excel"></i>
                                </span>
                                <div>
                                    <h3 style="margin:0; font-size:1.08rem; font-weight:900; color:#0f172a;">Excel Maestro de Rescate (.xlsx)</h3>
                                    <span style="font-size:0.78rem; color:#15803d; font-weight:700;">100% Fórmulas Automáticas · Offline</span>
                                </div>
                            </div>
                            <ul style="margin:0.5rem 0 1rem; padding-left:1.15rem; color:#334155; font-size:0.86rem; line-height:1.55;">
                                <li><strong>7 pestañas</strong>: Resumen global, Parrilla de Horarios y Pistas, y 1 hoja por categoría.</li>
                                <li><strong>Clasificación automática</strong> por Puntos, Diferencia de juegos y Juegos a favor.</li>
                                <li><strong>Cruces automáticos</strong> de grupos a Cuartos, Semis y Finales con pistas y horas oficiales.</li>
                                <li>Solo escribes los juegos en las <strong>celdas amarillas</strong> (y TB A/B si empatan).</li>
                            </ul>
                        </div>
                        <a href="RESCATE_TORNEO_SOMOSPADEL_BCN.xlsx" download="RESCATE_TORNEO_SOMOSPADEL_BCN.xlsx"
                           style="display:inline-flex; align-items:center; justify-content:center; gap:0.55rem; background:#16a34a; color:#ffffff; text-decoration:none; font-weight:800; font-size:0.95rem; padding:0.8rem 1rem; border-radius:10px; transition:filter 0.15s;">
                            <i class="fas fa-download"></i> Descargar Excel de Rescate (.xlsx)
                        </a>
                    </div>

                    <!-- Tarjeta 2: Snapshot en Vivo -->
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem; box-shadow:0 2px 10px rgba(15,23,42,0.04); display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.65rem;">
                                <span style="width:40px; height:40px; border-radius:10px; background:#eff6ff; color:#1d4ed8; display:inline-flex; align-items:center; justify-content:center; font-size:1.2rem;">
                                    <i class="fas fa-database"></i>
                                </span>
                                <div>
                                    <h3 style="margin:0; font-size:1.08rem; font-weight:900; color:#0f172a;">Exportar Estado Actual</h3>
                                    <span style="font-size:0.78rem; color:#475569; font-weight:700;">Copia inmediata de los resultados de hoy</span>
                                </div>
                            </div>
                            <p style="margin:0.4rem 0 1rem; color:#475569; font-size:0.86rem; line-height:1.5;">
                                Si la app falla a mitad del torneo, descarga aquí todos los marcadores ya introducidos en formato CSV (para abrir en Excel) o copia completa JSON para restaurar en otro equipo.
                            </p>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:0.55rem;">
                            <button type="button" onclick="downloadCurrentResultsCSV()"
                                style="display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; background:#1d4ed8; color:#ffffff; border:none; font-weight:800; font-size:0.9rem; padding:0.72rem 1rem; border-radius:10px; cursor:pointer; font-family:inherit;">
                                <i class="fas fa-file-csv"></i> Exportar Resultados Actuales (CSV)
                            </button>
                            <button type="button" onclick="downloadFullBackupJSON()"
                                style="display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; font-weight:800; font-size:0.88rem; padding:0.68rem 1rem; border-radius:10px; cursor:pointer; font-family:inherit;">
                                <i class="fas fa-shield-alt"></i> Descargar Copia JSON Completa
                            </button>
                        </div>
                    </div>

                    <!-- Tarjeta 3: Material Imprimible y Protocolo -->
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem; box-shadow:0 2px 10px rgba(15,23,42,0.04); display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.65rem;">
                                <span style="width:40px; height:40px; border-radius:10px; background:#fef3c7; color:#b45309; display:inline-flex; align-items:center; justify-content:center; font-size:1.2rem;">
                                    <i class="fas fa-clipboard-check"></i>
                                </span>
                                <div>
                                    <h3 style="margin:0; font-size:1.08rem; font-weight:900; color:#0f172a;">Plan B en Papel y Protocolo</h3>
                                    <span style="font-size:0.78rem; color:#475569; font-weight:700;">Respaldo físico para mesa de control</span>
                                </div>
                            </div>
                            <ol style="margin:0.4rem 0 1rem; padding-left:1.15rem; color:#334155; font-size:0.85rem; line-height:1.55;">
                                <li>Guarda el <strong>Excel Maestro</strong> en el escritorio del portátil antes de empezar.</li>
                                <li>Imprime las <strong>Hojas de Pista A4</strong> por si falla incluso el portátil.</li>
                                <li>Si cae Internet, la app sigue guardando en local; exporta CSV y pásalo al Excel.</li>
                            </ol>
                        </div>
                        <a href="hojas-pistas-a4.html" target="_blank" rel="noopener"
                           style="display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; background:#0f172a; color:#ffffff; text-decoration:none; font-weight:800; font-size:0.9rem; padding:0.75rem 1rem; border-radius:10px;">
                            <i class="fas fa-print"></i> Abrir Hojas de Pista A4 (Imprimir)
                        </a>
                    </div>
                </div>

                <!-- Tabla de referencia rápida de cruces y pistas de eliminatorias -->
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.2rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
                    <h3 style="margin:0 0 0.85rem; font-size:1.02rem; font-weight:900; color:#0f172a; display:flex; align-items:center; gap:0.5rem;">
                        <i class="fas fa-sitemap" style="color:#16a34a;"></i> Referencia Rápida de Cruces, Horarios y Pistas (Fase Final)
                    </h3>
                    <div style="overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:0.86rem;">
                            <thead>
                                <tr style="background:#f8fafc; color:#334155; text-align:left; border-bottom:2px solid #e2e8f0;">
                                    <th style="padding:0.65rem 0.75rem;">Categoría</th>
                                    <th style="padding:0.65rem 0.75rem;">Cuartos</th>
                                    <th style="padding:0.65rem 0.75rem;">Semifinales</th>
                                    <th style="padding:0.65rem 0.75rem;">Final</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${playoffReference.map(r => `
                                    <tr style="border-bottom:1px solid #f1f5f9;">
                                        <td style="padding:0.65rem 0.75rem; font-weight:800; color:#0f172a; white-space:nowrap;">${escapeHtmlRescue(r.cat)}</td>
                                        <td style="padding:0.65rem 0.75rem; color:#475569;">${escapeHtmlRescue(r.q)}</td>
                                        <td style="padding:0.65rem 0.75rem; color:#0f172a; font-weight:600;">${escapeHtmlRescue(r.s)}</td>
                                        <td style="padding:0.65rem 0.75rem; color:#15803d; font-weight:800; white-space:nowrap;">${escapeHtmlRescue(r.f)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    window.renderAdminRescueSection = renderAdminRescueSection;
    window.downloadCurrentResultsCSV = downloadCurrentResultsCSV;
    window.downloadFullBackupJSON = downloadFullBackupJSON;
})();
