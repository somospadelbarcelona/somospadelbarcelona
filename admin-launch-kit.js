// ============================================================================
// KIT DE DIFUSIÓN Y PRESENTACIÓN PARA JUGADORES — 5º OPEN SOMOSPÁDEL BCN
// Sección integrada en admin.html (data-mode="launchkit")
// ============================================================================

(function () {
    const LAUNCH_KIT_STORAGE_KEY = 'somospadel_launchkit_state_v1';

    const DEFAULT_STATE = {
        tournamentTitle: '5º OPEN SOMOSPÁDEL BCN',
        subtitle: 'Horarios, pistas, grupos y resultados en directo',
        appUrl: 'https://somospadelbarcelona.github.io/somospadelbarcelona/',
        clubNote: 'Sin descargas ni registros · Funciona en iPhone y Android',
        checklist: {
            schedules: false,
            mobileTest: false,
            tvMode: false,
            posters: false,
            whatsappSent: false
        }
    };

    function loadLaunchKitState() {
        try {
            const raw = localStorage.getItem(LAUNCH_KIT_STORAGE_KEY);
            if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
            const parsed = JSON.parse(raw);
            return {
                ...DEFAULT_STATE,
                ...parsed,
                checklist: { ...DEFAULT_STATE.checklist, ...(parsed.checklist || {}) }
            };
        } catch {
            return JSON.parse(JSON.stringify(DEFAULT_STATE));
        }
    }

    function saveLaunchKitState(state) {
        try {
            localStorage.setItem(LAUNCH_KIT_STORAGE_KEY, JSON.stringify(state));
        } catch { /* ignore */ }
    }

    let lkState = loadLaunchKitState();

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getMessages(s) {
        const title = s.tournamentTitle.trim() || DEFAULT_STATE.tournamentTitle;
        const url = s.appUrl.trim() || DEFAULT_STATE.appUrl;

        const whatsappMain =
`🎾 *¡YA ESTÁ ACTIVA LA APP OFICIAL DEL ${title}!* 🔥

Desde hoy puedes seguir todo el torneo en directo desde tu móvil, sin descargar nada de la tienda:

✅ *Mi Torneo:* consulta tu próximo partido, hora y pista al instante.
✅ *Horarios y Pistas:* programación completa actualizada al minuto.
✅ *Grupos y Clasificación:* tablas en vivo y opciones de playoff.
✅ *Cuadros Eliminatorios:* cuartos, semifinales y finales en directo.

📲 *Entra ahora aquí:*
${url}

💡 _Truco: ábrela en el navegador y pulsa "Añadir a pantalla de inicio" para tenerla como una app más._

¡Nos vemos en pista! 💪🎾`;

        const whatsappInstall =
`📲 *¿Cómo instalar la App del ${title} en 10 segundos?*

No ocupa espacio y no hace falta pasar por App Store ni Google Play:

🍏 *En iPhone (Safari):*
1️⃣ Abre ${url}
2️⃣ Pulsa el botón *Compartir* (cuadrado con flecha hacia arriba)
3️⃣ Elige *"Añadir a pantalla de inicio"* y pulsa *Añadir*

🤖 *En Android (Chrome):*
1️⃣ Abre ${url}
2️⃣ Pulsa el menú *⋮* (arriba a la derecha) o el banner inferior
3️⃣ Pulsa *"Instalar aplicación"* / *"Añadir a pantalla de inicio"*

¡Listo! Ya tendrás el icono oficial de SomosPádel BCN en tu móvil 🎾⚡`;

        const instagramPost =
`🎾🔥 ¡LLEGA LA APP OFICIAL DEL ${title}! 🔥🎾

Todo el torneo en la palma de tu mano y en tiempo real:
📍 Tu próximo partido y pista en 1 toque
📊 Clasificaciones de grupos al instante
🏆 Cuadros eliminatorios en directo
⚡ Sin descargas · 100% gratis

👉 Entra desde el enlace de nuestra bio o escanea el QR en el club:
${url}

#SomosPadelBCN #PadelBarcelona #TorneoPadel #OpenSomosPadel #PadelEnDirecto`;

        return { whatsappMain, whatsappInstall, instagramPost };
    }

    function notify(msg, type = 'success') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type, 3200);
        } else {
            alert(msg);
        }
    }

    async function copyText(text, btnEl) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            if (btnEl) {
                const orig = btnEl.innerHTML;
                btnEl.innerHTML = '<i class="fas fa-check"></i> ¡Copiado!';
                btnEl.classList.add('lk-btn-copied');
                setTimeout(() => {
                    btnEl.innerHTML = orig;
                    btnEl.classList.remove('lk-btn-copied');
                }, 1800);
            }
            notify('Texto copiado al portapapeles', 'success');
        } catch {
            notify('No se pudo copiar automáticamente. Selecciónalo manualmente.', 'warning');
        }
    }

    async function exportElementToPng(elementId, filename, scale = 3) {
        const el = document.getElementById(elementId);
        if (!el) return;
        if (typeof window.html2canvas !== 'function') {
            notify('Cargando motor de exportación... inténtalo de nuevo en 2 segundos.', 'warning');
            return;
        }
        notify('Generando imagen en alta calidad...', 'info');
        try {
            const canvas = await window.html2canvas(el, {
                scale,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#070d19',
                logging: false,
                imageTimeout: 10000,
                onclone: (clonedDoc) => {
                    const clonedEl = clonedDoc.getElementById(elementId);
                    if (clonedEl) {
                        clonedEl.style.transform = 'none';
                        clonedEl.style.marginBottom = '0';
                    }
                }
            });
            const link = document.createElement('a');
            link.download = filename;
            link.href = canvas.toDataURL('image/png', 1.0);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            notify(`Descargado: ${filename}`, 'success');
        } catch (err) {
            console.error('Error exportando creatividad:', err);
            notify('Error al generar el PNG. Prueba la opción Imprimir / PDF.', 'error');
        }
    }

    function printPosterA4() {
        const poster = document.getElementById('lk-poster-a4');
        if (!poster) return;
        const win = window.open('', '_blank', 'width=900,height=1180');
        if (!win) {
            notify('Permite ventanas emergentes para imprimir el cartel A4.', 'warning');
            return;
        }
        const styleTags = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
            .map(n => n.outerHTML)
            .join('\n');

        win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Cartel A4 — ${escapeHtml(lkState.tournamentTitle)}</title>
${styleTags}
<style>
    @page { size: A4 portrait; margin: 0; }
    html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #070d19 !important;
        width: 210mm;
        height: 297mm;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        overflow: hidden;
    }
    .lk-poster-a4 {
        width: 210mm !important;
        height: 297mm !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
        transform: none !important;
    }
</style>
</head>
<body>
    ${poster.outerHTML}
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 450);
        };
    <\/script>
</body>
</html>`);
        win.document.close();
    }

    function updateDynamicTexts() {
        const msgs = getMessages(lkState);
        const taWa = document.getElementById('lk-msg-wa-main');
        const taInst = document.getElementById('lk-msg-wa-install');
        const taIg = document.getElementById('lk-msg-ig');
        if (taWa) taWa.value = msgs.whatsappMain;
        if (taInst) taInst.value = msgs.whatsappInstall;
        if (taIg) taIg.value = msgs.instagramPost;

        // Actualizar textos en creatividades
        document.querySelectorAll('[data-lk-bind="title"]').forEach(el => {
            el.textContent = lkState.tournamentTitle || DEFAULT_STATE.tournamentTitle;
        });
        document.querySelectorAll('[data-lk-bind="subtitle"]').forEach(el => {
            el.textContent = lkState.subtitle || DEFAULT_STATE.subtitle;
        });
        document.querySelectorAll('[data-lk-bind="url"]').forEach(el => {
            el.textContent = (lkState.appUrl || DEFAULT_STATE.appUrl).replace(/^https?:\/\//, '').replace(/\/$/, '');
        });
        document.querySelectorAll('[data-lk-bind="clubNote"]').forEach(el => {
            el.textContent = lkState.clubNote || DEFAULT_STATE.clubNote;
        });
    }

    function renderAdminLaunchKitSection() {
        const container = document.getElementById('admin-launchkit-view');
        if (!container) return;

        const msgs = getMessages(lkState);
        const cleanUrl = (lkState.appUrl || DEFAULT_STATE.appUrl).replace(/^https?:\/\//, '').replace(/\/$/, '');
        const doneCount = Object.values(lkState.checklist).filter(Boolean).length;
        const totalChecks = Object.keys(lkState.checklist).length;

        container.innerHTML = `
        <div class="lk-shell">
            <!-- Cabecera -->
            <div class="lk-hero">
                <div class="lk-hero-left">
                    <img src="logo-somospadel-bcn.png" alt="SomosPádel BCN" class="lk-hero-logo">
                    <div>
                        <span class="lk-badge"><i class="fas fa-bullhorn"></i> KIT OFICIAL DE PRESENTACIÓN</span>
                        <h2 class="lk-hero-title">Presentar la App a los Jugadores</h2>
                        <p class="lk-hero-sub">Mensajes listos para WhatsApp e Instagram, Cartel A4 imprimible y Story 9:16 en alta calidad con tu marca y QR oficial.</p>
                    </div>
                </div>
                <div class="lk-hero-actions">
                    <a href="index.html" target="_blank" class="lk-quick-link"><i class="fas fa-mobile-alt"></i> Ver App</a>
                    <a href="triptico-app-torneo.html" target="_blank" class="lk-quick-link"><i class="fas fa-book-open"></i> Tríptico PDF</a>
                    <a href="tv.html" target="_blank" class="lk-quick-link"><i class="fas fa-tv"></i> Modo TV</a>
                    <a href="qr-app-oficial.svg" download="QR-App-SomosPadel-BCN.svg" class="lk-quick-link lk-quick-volt"><i class="fas fa-qrcode"></i> Descargar QR SVG</a>
                </div>
            </div>

            <!-- Barra de personalización rápida -->
            <div class="lk-config-card">
                <div class="lk-section-head">
                    <h3><i class="fas fa-sliders-h"></i> Personalización rápida (se actualiza en tiempo real en textos y carteles)</h3>
                </div>
                <div class="lk-config-grid">
                    <label class="lk-field">
                        <span>Nombre del Torneo</span>
                        <input type="text" id="lk-input-title" value="${escapeHtml(lkState.tournamentTitle)}">
                    </label>
                    <label class="lk-field">
                        <span>Subtítulo / Reclamo</span>
                        <input type="text" id="lk-input-subtitle" value="${escapeHtml(lkState.subtitle)}">
                    </label>
                    <label class="lk-field">
                        <span>URL Oficial de la App</span>
                        <input type="url" id="lk-input-url" value="${escapeHtml(lkState.appUrl)}">
                    </label>
                    <label class="lk-field">
                        <span>Nota al pie del cartel</span>
                        <input type="text" id="lk-input-note" value="${escapeHtml(lkState.clubNote)}">
                    </label>
                </div>
            </div>

            <!-- BLOQUE 1: MENSAJES LISTOS PARA COPIAR -->
            <div class="lk-block">
                <div class="lk-section-head">
                    <h3><i class="fab fa-whatsapp" style="color:#16a34a;"></i> 1. Mensajes listos para enviar a jugadores</h3>
                    <span class="lk-pill-info">Copia en 1 clic o abre directamente en WhatsApp</span>
                </div>
                <div class="lk-messages-grid">
                    <div class="lk-msg-card">
                        <div class="lk-msg-head">
                            <span class="lk-msg-tag lk-tag-wa"><i class="fab fa-whatsapp"></i> WhatsApp · Lanzamiento</span>
                            <div class="lk-msg-btns">
                                <button type="button" class="lk-btn lk-btn-primary" onclick="window.lkCopyMessage('lk-msg-wa-main', this)">
                                    <i class="fas fa-copy"></i> Copiar
                                </button>
                                <button type="button" class="lk-btn lk-btn-wa" onclick="window.lkOpenWhatsApp('lk-msg-wa-main')">
                                    <i class="fab fa-whatsapp"></i> Enviar
                                </button>
                            </div>
                        </div>
                        <textarea id="lk-msg-wa-main" class="lk-textarea" rows="11">${escapeHtml(msgs.whatsappMain)}</textarea>
                    </div>

                    <div class="lk-msg-card">
                        <div class="lk-msg-head">
                            <span class="lk-msg-tag lk-tag-blue"><i class="fas fa-mobile-alt"></i> Mini-Guía Instalación</span>
                            <div class="lk-msg-btns">
                                <button type="button" class="lk-btn lk-btn-primary" onclick="window.lkCopyMessage('lk-msg-wa-install', this)">
                                    <i class="fas fa-copy"></i> Copiar
                                </button>
                                <button type="button" class="lk-btn lk-btn-wa" onclick="window.lkOpenWhatsApp('lk-msg-wa-install')">
                                    <i class="fab fa-whatsapp"></i> Enviar
                                </button>
                            </div>
                        </div>
                        <textarea id="lk-msg-wa-install" class="lk-textarea" rows="11">${escapeHtml(msgs.whatsappInstall)}</textarea>
                    </div>

                    <div class="lk-msg-card">
                        <div class="lk-msg-head">
                            <span class="lk-msg-tag lk-tag-ig"><i class="fab fa-instagram"></i> Instagram · Post / Bio</span>
                            <div class="lk-msg-btns">
                                <button type="button" class="lk-btn lk-btn-primary" onclick="window.lkCopyMessage('lk-msg-ig', this)">
                                    <i class="fas fa-copy"></i> Copiar
                                </button>
                            </div>
                        </div>
                        <textarea id="lk-msg-ig" class="lk-textarea" rows="11">${escapeHtml(msgs.instagramPost)}</textarea>
                    </div>
                </div>
            </div>

            <!-- BLOQUE 2: CREATIVIDADES VISUALES EN ALTA CALIDAD -->
            <div class="lk-block">
                <div class="lk-section-head">
                    <h3><i class="fas fa-palette" style="color:#0284c7;"></i> 2. Creatividades oficiales en alta calidad</h3>
                    <span class="lk-pill-info">Exportación PNG 3x nítida + Impresión A4 sin márgenes</span>
                </div>

                <div class="lk-creatives-grid">
                    <!-- CARTEL A4 PARA EL CLUB -->
                    <div class="lk-creative-col">
                        <div class="lk-creative-bar">
                            <div>
                                <strong>Cartel Oficial A4 (Recepción y Pistas)</strong>
                                <small>Listo para imprimir o exportar en PNG HD</small>
                            </div>
                            <div class="lk-creative-actions">
                                <button type="button" class="lk-btn lk-btn-volt" onclick="window.lkDownloadPoster()">
                                    <i class="fas fa-download"></i> PNG HD
                                </button>
                                <button type="button" class="lk-btn lk-btn-dark" onclick="window.lkPrintPoster()">
                                    <i class="fas fa-print"></i> Imprimir / PDF
                                </button>
                            </div>
                        </div>

                        <div class="lk-preview-stage">
                            <div id="lk-poster-a4" class="lk-poster-a4">
                                <div class="lkp-glow-top"></div>
                                <div class="lkp-glow-bottom"></div>

                                <div class="lkp-header">
                                    <img src="logo-somospadel-bcn.png" alt="SomosPádel BCN" class="lkp-logo">
                                    <div class="lkp-badge-pill">APP OFICIAL EN DIRECTO</div>
                                    <h1 class="lkp-title" data-lk-bind="title">${escapeHtml(lkState.tournamentTitle)}</h1>
                                    <p class="lkp-subtitle" data-lk-bind="subtitle">${escapeHtml(lkState.subtitle)}</p>
                                </div>

                                <div class="lkp-qr-hero">
                                    <div class="lkp-qr-frame">
                                        <img src="qr-app-oficial.svg" alt="QR App Oficial" class="lkp-qr-img">
                                    </div>
                                    <div class="lkp-qr-cta">
                                        <span class="lkp-scan-label">ESCANEA CON TU CÁMARA</span>
                                        <span class="lkp-url-text" data-lk-bind="url">${escapeHtml(cleanUrl)}</span>
                                    </div>
                                </div>

                                <div class="lkp-features">
                                    <div class="lkp-feat">
                                        <div class="lkp-feat-ico"><i class="fas fa-crosshairs"></i></div>
                                        <div>
                                            <strong>Mi Torneo</strong>
                                            <span>Tu próxima pista y rival al instante</span>
                                        </div>
                                    </div>
                                    <div class="lkp-feat">
                                        <div class="lkp-feat-ico"><i class="fas fa-clock"></i></div>
                                        <div>
                                            <strong>Horarios en Vivo</strong>
                                            <span>Programación por hora y pista</span>
                                        </div>
                                    </div>
                                    <div class="lkp-feat">
                                        <div class="lkp-feat-ico"><i class="fas fa-list-ol"></i></div>
                                        <div>
                                            <strong>Grupos y Puntos</strong>
                                            <span>Clasificación actualizada al minuto</span>
                                        </div>
                                    </div>
                                    <div class="lkp-feat">
                                        <div class="lkp-feat-ico"><i class="fas fa-trophy"></i></div>
                                        <div>
                                            <strong>Cuadros Playoff</strong>
                                            <span>Cuartos, semis y finales en directo</span>
                                        </div>
                                    </div>
                                </div>

                                <div class="lkp-footer">
                                    <div class="lkp-install-strip">
                                        <span><i class="fab fa-apple"></i> iPhone: Compartir → Añadir a inicio</span>
                                        <span class="lkp-dot">•</span>
                                        <span><i class="fab fa-android"></i> Android: Menú ⋮ → Instalar app</span>
                                    </div>
                                    <div class="lkp-foot-note" data-lk-bind="clubNote">${escapeHtml(lkState.clubNote)}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- STORY 9:16 WHATSAPP / INSTAGRAM -->
                    <div class="lk-creative-col">
                        <div class="lk-creative-bar">
                            <div>
                                <strong>Story 9:16 (WhatsApp Status & Instagram)</strong>
                                <small>Exportación vertical HD 1080×1920 px</small>
                            </div>
                            <div class="lk-creative-actions">
                                <button type="button" class="lk-btn lk-btn-volt" onclick="window.lkDownloadStory()">
                                    <i class="fas fa-download"></i> Descargar Story PNG
                                </button>
                            </div>
                        </div>

                        <div class="lk-preview-stage">
                            <div id="lk-story-card" class="lk-story-card">
                                <div class="lks-bg-ring"></div>

                                <div class="lks-top">
                                    <img src="logo-somospadel-bcn.png" alt="SomosPádel BCN" class="lks-logo">
                                    <span class="lks-pill">⚡ NUEVA APP OFICIAL</span>
                                </div>

                                <div class="lks-headline">
                                    <h2 data-lk-bind="title">${escapeHtml(lkState.tournamentTitle)}</h2>
                                    <p data-lk-bind="subtitle">${escapeHtml(lkState.subtitle)}</p>
                                </div>

                                <div class="lks-mid">
                                    <div class="lks-qr-box">
                                        <img src="qr-app-oficial.svg" alt="QR Oficial" class="lks-qr">
                                        <span>ESCANEA O ENTRA AL ENLACE</span>
                                    </div>
                                </div>

                                <div class="lks-chips">
                                    <div class="lks-chip"><i class="fas fa-check-circle"></i> Tu próximo partido y pista</div>
                                    <div class="lks-chip"><i class="fas fa-check-circle"></i> Grupos y cuadros en directo</div>
                                    <div class="lks-chip"><i class="fas fa-check-circle"></i> Sin descargas · 100% gratis</div>
                                </div>

                                <div class="lks-bottom">
                                    <div class="lks-cta-bar">INSTÁLALA EN 2 SEGUNDOS</div>
                                    <div class="lks-url" data-lk-bind="url">${escapeHtml(cleanUrl)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- BLOQUE 3: CHECKLIST PRE-LANZAMIENTO -->
            <div class="lk-block">
                <div class="lk-section-head">
                    <h3><i class="fas fa-clipboard-check" style="color:#7c3aed;"></i> 3. Checklist rápido antes de difundir</h3>
                    <span class="lk-pill-info" id="lk-check-counter">${doneCount} / ${totalChecks} completados</span>
                </div>
                <div class="lk-checklist-grid">
                    ${renderCheckItem('schedules', 'Horarios y grupos revisados', 'Confirmar que los partidos publicados son los definitivos (o indicar si son provisionales).')}
                    ${renderCheckItem('mobileTest', 'Prueba real en iPhone y Android', 'Abrir el enlace en un móvil y verificar que la carga y "Añadir a pantalla de inicio" funcionan.')}
                    ${renderCheckItem('tvMode', 'Modo TV listo en el club', 'Proyectar tv.html en la pantalla de recepción/zona social con el QR visible.')}
                    ${renderCheckItem('posters', 'Carteles A4 impresos', 'Colocar el cartel con QR en recepción, tablón de cuadros y accesos a pistas.')}
                    ${renderCheckItem('whatsappSent', 'Mensaje enviado a jugadores', 'Compartir el mensaje de lanzamiento y la mini-guía de instalación en los grupos de WhatsApp.')}
                </div>
            </div>
        </div>`;

        // Listeners de personalización en tiempo real
        const bindInput = (id, key) => {
            const inp = document.getElementById(id);
            if (!inp) return;
            inp.addEventListener('input', () => {
                lkState[key] = inp.value;
                saveLaunchKitState(lkState);
                updateDynamicTexts();
            });
        };
        bindInput('lk-input-title', 'tournamentTitle');
        bindInput('lk-input-subtitle', 'subtitle');
        bindInput('lk-input-url', 'appUrl');
        bindInput('lk-input-note', 'clubNote');
    }

    function renderCheckItem(key, title, desc) {
        const checked = !!lkState.checklist[key];
        return `
            <label class="lk-check-item ${checked ? 'is-done' : ''}">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="window.lkToggleCheck('${key}', this)">
                <div class="lk-check-body">
                    <strong>${escapeHtml(title)}</strong>
                    <span>${escapeHtml(desc)}</span>
                </div>
            </label>`;
    }

    window.lkCopyMessage = function (textareaId, btnEl) {
        const ta = document.getElementById(textareaId);
        if (!ta) return;
        copyText(ta.value, btnEl);
    };

    window.lkOpenWhatsApp = function (textareaId) {
        const ta = document.getElementById(textareaId);
        if (!ta) return;
        const url = 'https://wa.me/?text=' + encodeURIComponent(ta.value);
        window.open(url, '_blank', 'noopener');
    };

    window.lkDownloadPoster = function () {
        exportElementToPng('lk-poster-a4', 'Cartel-A4-App-SomosPadel-BCN.png', 3);
    };

    window.lkPrintPoster = function () {
        printPosterA4();
    };

    window.lkDownloadStory = function () {
        exportElementToPng('lk-story-card', 'Story-9x16-App-SomosPadel-BCN.png', 3);
    };

    window.lkToggleCheck = function (key, inputEl) {
        lkState.checklist[key] = !!inputEl.checked;
        saveLaunchKitState(lkState);
        const label = inputEl.closest('.lk-check-item');
        if (label) label.classList.toggle('is-done', !!inputEl.checked);
        const doneCount = Object.values(lkState.checklist).filter(Boolean).length;
        const totalChecks = Object.keys(lkState.checklist).length;
        const counter = document.getElementById('lk-check-counter');
        if (counter) counter.textContent = `${doneCount} / ${totalChecks} completados`;
    };

    window.renderAdminLaunchKitSection = renderAdminLaunchKitSection;
})();
