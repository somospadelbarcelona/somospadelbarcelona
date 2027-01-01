// ============================================================
// SOMOSPADEL BARCELONA - GENERADOR OFICIAL DE INFORMES PDF
// Incluye: Programación, Clasificación, Resultados, Eliminatorias,
//          Estadísticas y Normativa Oficial
// ============================================================

(function () {
    'use strict';

    const BRAND_NAVY = [15, 23, 42];
    const BRAND_VOLT = [204, 255, 0];
    const BRAND_SKY = [2, 132, 199];
    const BRAND_GREEN = [21, 128, 61];
    const BRAND_SLATE = [71, 85, 105];
    const BRAND_LIGHT = [241, 245, 249];
    const OFFICIAL_APP_URL = 'https://somospadelbarcelona.github.io/somospadelbarcelona/';

    const OFFICIAL_RULES = [
        {
            num: '01',
            title: 'FORMATO Y SISTEMA DE JUEGO',
            items: [
                ['Calentamiento', 'Máximo 3 minutos previos al inicio del primer partido en pista para garantizar la puntualidad de los turnos.'],
                ['Punto de Oro (40-40)', 'Todos los juegos se deciden mediante Punto de Oro. La pareja restadora elige el lado del resto (en categoría mixta, saca jugador al jugador del mismo sexo si así lo acuerda la organización).'],
                ['Duración y bocina', 'Los partidos de fase de grupos se disputan a 30 minutos. Al sonar la bocina, el juego en curso no puntúa. Excepción: si el marcador está empatado a juegos (ej. 3-3), el punto en curso (o un punto decisivo si aún no había comenzado) determinará el ganador del partido.']
            ]
        },
        {
            num: '02',
            title: 'PUNTUALIDAD, W.O. Y LESIONES',
            items: [
                ['Cortesía y W.O. (Walkover)', 'Los jugadores deberán estar en la zona de pistas antes de su turno. Pasados 5 minutos de cortesía desde el aviso por megafonía sin presentarse la pareja, se aplicará W.O. (partido perdido).'],
                ['Lesión o retirada', 'En caso de lesión durante un partido, la pareja dispondrá de un máximo de 5 minutos de atención. Si no puede continuar, se dará el partido por finalizado adjudicando la victoria a la pareja rival.'],
                ['Sustituciones', 'Solo se permitirán sustituciones por lesión justificada antes del inicio de la fase eliminatoria y siempre con autorización expresa de la Dirección del Torneo (jugador de nivel equivalente o inferior).']
            ]
        },
        {
            num: '03',
            title: 'PUNTUACIÓN Y CRITERIOS DE DESEMPATE',
            items: [
                ['1º Puntos', 'Victoria = 3 pts · Empate = 1 pt · Derrota = 0 pts (si suena la bocina con empate a juegos, el punto decisivo otorga los 3 pts).'],
                ['2º Diferencia de juegos', 'Mejor diferencia general de juegos en el grupo (Juegos a favor - Juegos en contra).'],
                ['3º Enfrentamiento directo', 'Ganador del duelo directo (o mini-tabla exclusiva entre las parejas implicadas si empatan 3 o más).'],
                ['4º Juegos a favor', 'Mayor número total de juegos ganados (GF) en la fase de grupos.'],
                ['5º Sorteo técnico', 'Únicamente si persiste empate técnico absoluto en los cuatro criterios anteriores.']
            ]
        },
        {
            num: '04',
            title: 'ELIMINATORIAS Y CONSOLACIÓN',
            items: [
                ['Clasificación a cuadro final', 'Acceden a cuartos/semifinales las mejores parejas de cada grupo según la clasificación oficial publicada en la app y en carpa central.'],
                ['Formato de eliminatorias y final', 'Cuartos y Semifinales se disputan a 30 minutos, y la Final a 1 set o 40 minutos. En fase eliminatoria no existe el empate: en caso de igualdad al finalizar el tiempo o el set, se disputará un tie-break decisivo (o punto de oro según indique la Dirección del Torneo en pista).'],
                ['Consolación', 'Se habilitarán unas pistas —que se avisarán a través de la app— para que quien quiera pueda seguir jugando una vez quede eliminado.']
            ]
        },
        {
            num: '05',
            title: 'PROTOCOLO EN PISTA Y FAIR PLAY',
            items: [
                ['Autoarbitraje (Duda = Repetición)', 'Los partidos se rigen por autoarbitraje y máxima deportividad. Ante cualquier duda razonable en una bola dudosa, se repite el punto sin discusión.'],
                ['Entrega de resultados', 'Al finalizar el partido, la pareja ganadora debe comunicar inmediatamente el marcador en la carpa central y verificar que aparezca correctamente en la app.'],
                ['Avisos y conducta', 'Los turnos y sorteos se anuncian por megafonía y WhatsApp. Cualquier conducta antideportiva grave podrá ser sancionada por la organización incluso con la descalificación.']
            ]
        },
        {
            num: '06',
            title: 'ORGANIZACIÓN, FUERZA MAYOR Y DERECHOS',
            items: [
                ['Dirección del Torneo', 'La organización se reserva el derecho de modificar horarios, pistas o formato por causas de fuerza mayor (climatología o incidencias). La decisión del Director del Torneo será definitiva e inapelable.'],
                ['Derechos de imagen', 'Los participantes otorgan su consentimiento y autorización a Somospadel Barcelona para captar y publicar fotografías y vídeos del evento en sus redes sociales y medios oficiales.'],
                ['Responsabilidad', 'Cada participante declara encontrarse en condiciones físicas aptas para la práctica deportiva y se hace responsable de sus pertenencias en el recinto.']
            ]
        },
        {
            num: '07',
            title: 'EQUIPAMIENTO Y SERVICIOS',
            items: [
                ['Bolas oficiales', 'La organización proporciona botes de bolas nuevas oficiales para el desarrollo del torneo.'],
                ['Hidratación', 'Agua disponible para todos los jugadores durante toda la jornada del torneo.'],
                ['Instalaciones', 'Acceso a vestuarios, lavabos y zonas comunes del club junto a las pistas.']
            ]
        },
        {
            num: '08',
            title: 'PREMIOS Y EVENTO',
            items: [
                ['Welcome Pack', 'Pack de bienvenida sorpresa para todos los participantes inscritos en el torneo.'],
                ['Campeones y Subcampeones', 'Paletilla de jamón para los campeones. Subcampeones: bolsa con productos cosméticos de Laboratorios Lensa y protectores de pala de SevenKarbon.'],
                ['Sorteos y Consolación', 'Americana de Consolación: bolsa con productos cosméticos de Laboratorios Lensa + camiseta Almezheir. Además, gran sorteo de patrocinadores durante la entrega de trofeos.']
            ]
        }
    ];

    function getCategoriesList() {
        if (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.categories) && tournamentData.categories.length) {
            return tournamentData.categories;
        }
        if (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches)) {
            return [...new Set(tournamentData.matches.map(m => m.category).filter(Boolean))];
        }
        return [];
    }

    function openPdfExportModal() {
        const modal = document.getElementById('pdf-export-modal');
        if (!modal) return;

        const select = document.getElementById('pdf-category-select');
        if (select) {
            const cats = getCategoriesList();
            const currentVal = select.value || 'ALL';
            select.innerHTML = '<option value="ALL">Todas las categorías</option>' +
                cats.map(c => `<option value="${String(c).replace(/"/g, '&quot;')}">${String(c)}</option>`).join('');
            if (cats.includes(currentVal)) select.value = currentVal;
        }

        const myTeam = (localStorage.getItem('somospadel_my_team') || '').trim();
        const teamWrap = document.getElementById('pdf-team-filter-wrap');
        const teamChk = document.getElementById('pdf-only-my-team');
        const teamLbl = document.getElementById('pdf-only-my-team-label');
        if (teamWrap && teamChk && teamLbl) {
            if (myTeam) {
                teamWrap.style.display = 'flex';
                teamLbl.textContent = `Filtrar solo por mi pareja (${myTeam})`;
            } else {
                teamWrap.style.display = 'none';
                teamChk.checked = false;
            }
        }

        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closePdfExportModal() {
        const modal = document.getElementById('pdf-export-modal');
        if (!modal) return;
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    function toggleAllPdfSections(checked) {
        ['schedule', 'standings', 'results', 'playoffs', 'stats', 'rules'].forEach(id => {
            const el = document.getElementById(`pdf-sec-${id}`);
            if (el) el.checked = !!checked;
        });
    }

    function getOfficialAppUrl() {
        try {
            if (window.location && /^https?:$/i.test(window.location.protocol)) {
                const host = window.location.hostname || '';
                if (host && host !== 'localhost' && host !== '127.0.0.1') {
                    return window.location.origin + window.location.pathname;
                }
            }
        } catch (e) { /* fallback */ }
        return OFFICIAL_APP_URL;
    }

    function loadLogoDataUrl() {
        // 1. Usar el logo embebido en base64 (infalible incluso offline o en file://)
        if (typeof window.SOMOSPADEL_LOGO_DATA_URL === 'string' && window.SOMOSPADEL_LOGO_DATA_URL.startsWith('data:image/')) {
            return Promise.resolve(window.SOMOSPADEL_LOGO_DATA_URL);
        }
        // 2. Fallback via fetch -> Blob -> FileReader
        return fetch('logo-somospadel-bcn.png')
            .then(r => r.ok ? r.blob() : null)
            .then(blob => {
                if (!blob) return null;
                return new Promise((res) => {
                    const reader = new FileReader();
                    reader.onloadend = () => res(reader.result || null);
                    reader.onerror = () => res(null);
                    reader.readAsDataURL(blob);
                });
            })
            .catch(() => new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    try {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.naturalWidth || 160;
                        canvas.height = img.naturalHeight || 160;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0);
                        resolve(canvas.toDataURL('image/png'));
                    } catch (e) {
                        resolve(null);
                    }
                };
                img.onerror = () => resolve(null);
                img.src = 'logo-somospadel-bcn.png';
            }));
    }

    function loadQrFallbackImage(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || 180;
                    canvas.height = img.naturalHeight || 180;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } catch (e) {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=1&data=${encodeURIComponent(url)}`;
        });
    }

    async function drawHeaderQr(doc, url, x, y, boxSize) {
        // Fondo blanco redondeado con borde Volt de la marca
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...BRAND_VOLT);
        doc.setLineWidth(0.6);
        doc.roundedRect(x, y, boxSize, boxSize, 2, 2, 'FD');

        const pad = 1.6;
        const inner = boxSize - pad * 2;
        let drawn = false;

        if (typeof window.qrcode === 'function') {
            try {
                const qr = window.qrcode(0, 'M');
                qr.addData(url);
                qr.make();
                const count = qr.getModuleCount();
                const cell = inner / count;
                doc.setFillColor(...BRAND_NAVY);
                for (let r = 0; r < count; r++) {
                    for (let c = 0; c < count; c++) {
                        if (qr.isDark(r, c)) {
                            doc.rect(x + pad + c * cell, y + pad + r * cell, cell + 0.03, cell + 0.03, 'F');
                        }
                    }
                }
                drawn = true;
            } catch (e) {
                drawn = false;
            }
        }

        if (!drawn) {
            const qrImg = await loadQrFallbackImage(url);
            if (qrImg) {
                doc.addImage(qrImg, 'PNG', x + pad, y + pad, inner, inner);
            }
        }

        // Etiqueta bajo el QR
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(...BRAND_VOLT);
        doc.text('ESCANEA LA APP', x + boxSize / 2, y + boxSize + 3.4, { align: 'center' });
    }

    function formatStageLabel(m) {
        if (!m.stage || m.stage === 'group') return m.group ? `Grupo ${m.group}` : 'Grupos';
        const map = {
            quarter: 'Cuartos',
            semi: 'Semifinal',
            final: 'Final',
            consolation: 'Consolación'
        };
        return map[m.stage] || m.stage;
    }

    function formatStatusLabel(status) {
        if (status === 'finished') return 'Finalizado';
        if (status === 'live' || status === 'playing' || status === 'in-play') return 'En juego';
        return 'Pendiente';
    }

    function formatScore(m) {
        if (m.status === 'finished' || m.status === 'live' || m.status === 'playing' || m.status === 'in-play') {
            const a = m.scoreA !== undefined && m.scoreA !== null && m.scoreA !== '' ? m.scoreA : 0;
            const b = m.scoreB !== undefined && m.scoreB !== null && m.scoreB !== '' ? m.scoreB : 0;
            return `${a} - ${b}`;
        }
        return 'vs';
    }

    function ensureSpace(doc, y, needed, bottomReserve = 18) {
        const pageHeight = doc.internal.pageSize.getHeight();
        if (y + needed > pageHeight - bottomReserve) {
            doc.addPage();
            return 20;
        }
        return y;
    }

    function drawSectionHeader(doc, title, y) {
        y = ensureSpace(doc, y, 16);
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFillColor(...BRAND_NAVY);
        doc.roundedRect(14, y, pageWidth - 28, 9, 1.8, 1.8, 'F');
        // Acento lateral izquierdo con el Volt oficial de Somospadel
        doc.setFillColor(...BRAND_VOLT);
        doc.roundedRect(14, y, 3.2, 9, 1.2, 1.2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text(title.toUpperCase(), 20, y + 6.2);
        doc.setTextColor(15, 23, 42);
        return y + 13;
    }

    function drawSubHeader(doc, title, y) {
        y = ensureSpace(doc, y, 12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...BRAND_GREEN);
        doc.text(title, 14, y);
        doc.setDrawColor(...BRAND_VOLT);
        doc.setLineWidth(0.7);
        doc.line(14, y + 1.6, doc.internal.pageSize.getWidth() - 14, y + 1.6);
        doc.setTextColor(15, 23, 42);
        return y + 6;
    }

    function loadImageForCanvas(src) {
        return new Promise((resolve) => {
            if (!src) return resolve(null);
            const img = new Image();
            if (!String(src).startsWith('data:')) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    async function buildDynamicSponsorsStripDataUrl() {
        let activeList = [];
        if (typeof window.getCollaboratorsList === 'function') {
            activeList = window.getCollaboratorsList(true);
        } else if (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.collaborators)) {
            activeList = tournamentData.collaborators.filter(c => c && c.logo && c.active !== false);
        }
        if (!activeList || activeList.length === 0) return null;

        const loaded = (await Promise.all(activeList.map(c => loadImageForCanvas(c.logo)))).filter(Boolean);
        if (loaded.length === 0) return null;

        const canvasW = 1800;
        const canvasH = 170;
        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvasW, canvasH);

        const padX = 30;
        const padY = 16;
        const usableW = canvasW - padX * 2;
        const maxH = canvasH - padY * 2;
        const slotW = usableW / loaded.length;
        const maxLogoW = Math.min(slotW - 24, 240);

        loaded.forEach((img, idx) => {
            const natW = img.naturalWidth || img.width || 1;
            const natH = img.naturalHeight || img.height || 1;
            const ratio = Math.min(maxLogoW / natW, maxH / natH);
            const drawW = natW * ratio;
            const drawH = natH * ratio;
            const x = padX + idx * slotW + (slotW - drawW) / 2;
            const y = (canvasH - drawH) / 2;
            ctx.drawImage(img, x, y, drawW, drawH);
        });

        try {
            return canvas.toDataURL('image/png');
        } catch (e) {
            console.warn('No se pudo generar la tira dinámica de colaboradores para PDF:', e);
            return null;
        }
    }

    function addFooters(doc, logoData, sponsorsStrip) {
        const totalPages = doc.internal.getNumberOfPages();
        const pageWidth = doc.internal.getWidth ? doc.internal.getWidth() : doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);

            if (sponsorsStrip) {
                const stripW = pageWidth - 28;
                const stripH = 16.5;
                const boxY = pageHeight - 34.5;
                doc.setFillColor(255, 255, 255);
                doc.setDrawColor(226, 232, 240);
                doc.setLineWidth(0.3);
                doc.roundedRect(14, boxY, stripW, stripH + 4, 1.5, 1.5, 'FD');

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.2);
                doc.setTextColor(...BRAND_SLATE);
                doc.text('COLABORADORES OFICIALES', pageWidth / 2, boxY + 3, { align: 'center' });

                doc.addImage(sponsorsStrip, 'PNG', 15, boxY + 3.6, stripW - 2, stripH);
            }

            doc.setDrawColor(...BRAND_VOLT);
            doc.setLineWidth(0.5);
            doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);
            let footerTextX = 14;
            if (logoData) {
                doc.addImage(logoData, 'PNG', 14, pageHeight - 11, 6, 6);
                footerTextX = 22;
            }
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.8);
            doc.setTextColor(...BRAND_NAVY);
            doc.text('5º OPEN SOMOSPÁDEL BCN', footerTextX, pageHeight - 7);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text(' · Documento Oficial · App en directo', footerTextX + 39, pageHeight - 7);
            doc.text(`Página ${i} de ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
        }
    }

    async function buildAndSavePdf(options) {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            if (typeof showToast === 'function') {
                showToast('No se pudo cargar la librería PDF. Revisa tu conexión a internet.', 'error');
            } else {
                alert('No se pudo cargar la librería PDF.');
            }
            return;
        }

        const btn = document.getElementById('pdf-generate-btn');
        const originalHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generando PDF...';
        }

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pageWidth = doc.internal.pageSize.getWidth();
            const nowStr = new Date().toLocaleString('es-ES', {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            const logoData = await loadLogoDataUrl();
            const appUrl = getOfficialAppUrl();

            // --- PORTADA / CABECERA OFICIAL CON MARCA, LOGO Y QR ---
            doc.setFillColor(...BRAND_NAVY);
            doc.rect(0, 0, pageWidth, 38, 'F');
            // Franja oficial Volt (#ccff00) + línea sutil azul
            doc.setFillColor(...BRAND_VOLT);
            doc.rect(0, 38, pageWidth, 2.2, 'F');
            doc.setFillColor(...BRAND_SKY);
            doc.rect(0, 40.2, pageWidth, 0.6, 'F');

            if (logoData) {
                doc.addImage(logoData, 'PNG', 12, 6, 26, 26);
            }

            // QR de la App en la esquina superior derecha
            const qrBoxSize = 23;
            const qrX = pageWidth - 12 - qrBoxSize;
            await drawHeaderQr(doc, appUrl, qrX, 5.5, qrBoxSize);

            const titleX = logoData ? 42 : 14;
            const maxTitleWidth = qrX - titleX - 4;
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(15);
            doc.text('5º OPEN SOMOSPÁDEL BCN', titleX, 14.5, { maxWidth: maxTitleWidth });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(...BRAND_VOLT);
            doc.text(options.subtitle || 'Informe Oficial del Torneo', titleX, 22, { maxWidth: maxTitleWidth });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.2);
            doc.setTextColor(203, 213, 225);
            const catLabel = options.category === 'ALL' ? 'Todas las categorías' : `Categoría: ${options.category}`;
            const teamLabel = options.teamFilter ? `  ·  Pareja: ${options.teamFilter}` : '';
            doc.text(`${catLabel}${teamLabel}  ·  Generado: ${nowStr}`, titleX, 29, { maxWidth: maxTitleWidth });

            let y = 48;
            const includeSponsorsFooter = !!(options.sections.standings || options.sections.results || options.sections.playoffs);
            const dynamicSponsorsStrip = includeSponsorsFooter ? await buildDynamicSponsorsStripDataUrl() : null;
            const tableMargin = { left: 14, right: 14, bottom: dynamicSponsorsStrip ? 37 : 16 };

            const allMatches = (typeof tournamentData !== 'undefined' && Array.isArray(tournamentData.matches))
                ? tournamentData.matches
                : [];
            const catsToExport = options.category === 'ALL'
                ? getCategoriesList()
                : [options.category];
            const teamFilterNorm = (options.teamFilter || '').trim().toLowerCase();
            const matchTeamFilter = (m) => {
                if (!teamFilterNorm) return true;
                return String(m.teamA || '').toLowerCase().includes(teamFilterNorm) ||
                       String(m.teamB || '').toLowerCase().includes(teamFilterNorm);
            };
            const filteredMatches = (options.category === 'ALL'
                ? allMatches
                : allMatches.filter(m => m.category === options.category)
            ).filter(matchTeamFilter);

            // 1. PROGRAMACIÓN
            if (options.sections.schedule) {
                y = drawSectionHeader(doc, '1. Programación y Horarios', y);
                const sorted = [...filteredMatches].sort((a, b) => {
                    const ta = String(a.time || '99:99');
                    const tb = String(b.time || '99:99');
                    if (ta !== tb) return ta.localeCompare(tb);
                    return String(a.court || '').localeCompare(String(b.court || ''), undefined, { numeric: true });
                });

                if (!sorted.length) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(9);
                    doc.text('No hay partidos programados para los filtros seleccionados.', 14, y);
                    y += 8;
                } else {
                    doc.autoTable({
                        startY: y,
                        head: [['Hora', 'Pista', 'Categoría', 'Fase / Grupo', 'Partido', 'Estado']],
                        body: sorted.map(m => [
                            m.time || '-',
                            m.court ? `Pista ${m.court}` : '-',
                            m.category || '-',
                            formatStageLabel(m),
                            `${m.teamA || 'Por definir'}  vs  ${m.teamB || 'Por definir'}`,
                            formatStatusLabel(m.status)
                        ]),
                        styles: { fontSize: 7.8, cellPadding: 2.2, textColor: [15, 23, 42] },
                        headStyles: { fillColor: BRAND_SKY, textColor: 255, fontStyle: 'bold' },
                        alternateRowStyles: { fillColor: BRAND_LIGHT },
                        margin: tableMargin
                    });
                    y = doc.lastAutoTable.finalY + 10;
                }
            }

            // 2. CLASIFICACIÓN
            if (options.sections.standings) {
                y = drawSectionHeader(doc, '2. Clasificación Oficial (Fase de Grupos)', y);
                let anyStanding = false;

                catsToExport.forEach(cat => {
                    const catMatches = allMatches.filter(m => m.category === cat && (!m.stage || m.stage === 'group'));
                    const groups = [...new Set(catMatches.map(m => m.group).filter(Boolean))].sort();
                    if (!groups.length) return;

                    y = drawSubHeader(doc, `Categoría: ${cat}`, y);
                    groups.forEach(group => {
                        let rows = typeof window.getStandings === 'function' ? window.getStandings(cat, group) : [];
                        if (!rows || !rows.length) return;
                        if (teamFilterNorm) {
                            const hasTeam = rows.some(r => String(r.name || '').toLowerCase().includes(teamFilterNorm));
                            if (!hasTeam) return;
                        }
                        anyStanding = true;

                        y = ensureSpace(doc, y, 22);
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(8.8);
                        doc.setTextColor(...BRAND_SLATE);
                        doc.text(`Grupo ${group}`, 14, y);
                        y += 2.5;

                        doc.autoTable({
                            startY: y,
                            head: [['Pos', 'Pareja', 'PJ', 'PG', 'PE', 'PP', 'GF', 'GC', 'DIF', 'PTS']],
                            body: rows.map((r, idx) => [
                                `${idx + 1}º`,
                                r.name || '-',
                                r.played ?? 0,
                                r.won ?? 0,
                                r.tied ?? 0,
                                r.lost ?? 0,
                                r.gf ?? 0,
                                r.ga ?? 0,
                                (r.diff > 0 ? `+${r.diff}` : `${r.diff ?? 0}`),
                                r.points ?? 0
                            ]),
                            styles: { fontSize: 8, cellPadding: 2, halign: 'center' },
                            columnStyles: {
                                1: { halign: 'left', fontStyle: 'bold' },
                                9: { fontStyle: 'bold', textColor: BRAND_GREEN }
                            },
                            headStyles: { fillColor: BRAND_NAVY, textColor: 255, fontStyle: 'bold' },
                            alternateRowStyles: { fillColor: BRAND_LIGHT },
                            margin: tableMargin
                        });
                        y = doc.lastAutoTable.finalY + 7;
                    });
                });

                if (!anyStanding) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(9);
                    doc.text('Aún no hay clasificaciones disponibles.', 14, y);
                    y += 8;
                }
            }

            // 3. RESULTADOS
            if (options.sections.results) {
                y = drawSectionHeader(doc, '3. Resultados de Partidos', y);
                const played = filteredMatches.filter(m => m.status === 'finished' || m.status === 'live' || m.status === 'playing');

                if (!played.length) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(9);
                    doc.text('Todavía no se han registrado resultados para esta selección.', 14, y);
                    y += 8;
                } else {
                    doc.autoTable({
                        startY: y,
                        head: [['Categoría', 'Fase / Grupo', 'Pareja A', 'Marcador', 'Pareja B', 'Estado']],
                        body: played.map(m => [
                            m.category || '-',
                            formatStageLabel(m),
                            m.teamA || '-',
                            formatScore(m),
                            m.teamB || '-',
                            formatStatusLabel(m.status)
                        ]),
                        styles: { fontSize: 7.8, cellPadding: 2.2 },
                        columnStyles: {
                            3: { halign: 'center', fontStyle: 'bold', textColor: BRAND_SKY }
                        },
                        headStyles: { fillColor: BRAND_SKY, textColor: 255, fontStyle: 'bold' },
                        alternateRowStyles: { fillColor: BRAND_LIGHT },
                        margin: tableMargin
                    });
                    y = doc.lastAutoTable.finalY + 10;
                }
            }

            // 4. ELIMINATORIAS
            if (options.sections.playoffs) {
                y = drawSectionHeader(doc, '4. Cuadro de Eliminatorias', y);
                const stageOrder = { quarter: 1, semi: 2, final: 3, consolation: 4 };
                const playoffs = filteredMatches
                    .filter(m => m.stage && m.stage !== 'group')
                    .sort((a, b) => {
                        const ca = String(a.category || '').localeCompare(String(b.category || ''));
                        if (ca !== 0) return ca;
                        return (stageOrder[a.stage] || 9) - (stageOrder[b.stage] || 9);
                    });

                if (!playoffs.length) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(9);
                    doc.text('Las eliminatorias aún no están configuradas para esta selección.', 14, y);
                    y += 8;
                } else {
                    doc.autoTable({
                        startY: y,
                        head: [['Categoría', 'Ronda', 'Hora / Pista', 'Pareja A', 'Marcador', 'Pareja B']],
                        body: playoffs.map(m => [
                            m.category || '-',
                            formatStageLabel(m),
                            `${m.time || '-'} · P${m.court || '-'}`,
                            m.teamA || 'Por definir',
                            formatScore(m),
                            m.teamB || 'Por definir'
                        ]),
                        styles: { fontSize: 7.8, cellPadding: 2.3 },
                        columnStyles: {
                            1: { fontStyle: 'bold' },
                            4: { halign: 'center', fontStyle: 'bold', textColor: BRAND_GREEN }
                        },
                        headStyles: { fillColor: BRAND_NAVY, textColor: 255, fontStyle: 'bold' },
                        alternateRowStyles: { fillColor: BRAND_LIGHT },
                        margin: tableMargin
                    });
                    y = doc.lastAutoTable.finalY + 10;
                }
            }

            // 5. ESTADÍSTICAS
            if (options.sections.stats) {
                y = drawSectionHeader(doc, '5. Estadísticas del Torneo', y);
                const total = filteredMatches.length;
                const finished = filteredMatches.filter(m => m.status === 'finished');
                const live = filteredMatches.filter(m => m.status === 'live' || m.status === 'playing');
                const totalGames = finished.reduce((acc, m) => acc + (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0), 0);
                const avgGames = finished.length ? (totalGames / finished.length).toFixed(1) : '0.0';

                doc.autoTable({
                    startY: y,
                    head: [['Partidos Totales', 'Finalizados', 'En Juego', 'Juegos Disputados', 'Media Juegos / Partido']],
                    body: [[total, finished.length, live.length, totalGames, avgGames]],
                    styles: { fontSize: 9, cellPadding: 3, halign: 'center', fontStyle: 'bold' },
                    headStyles: { fillColor: BRAND_SKY, textColor: 255 },
                    margin: { left: 14, right: 14 }
                });
                y = doc.lastAutoTable.finalY + 7;

                // Top parejas por rendimiento
                const teamMap = {};
                finished.forEach(m => {
                    const sA = Number(m.scoreA) || 0;
                    const sB = Number(m.scoreB) || 0;
                    [
                        { name: m.teamA, cat: m.category, gf: sA, ga: sB, win: sA > sB },
                        { name: m.teamB, cat: m.category, gf: sB, ga: sA, win: sB > sA }
                    ].forEach(t => {
                        if (!t.name) return;
                        const key = `${t.cat}__${t.name}`;
                        if (!teamMap[key]) teamMap[key] = { name: t.name, cat: t.cat, pj: 0, pg: 0, gf: 0, ga: 0 };
                        teamMap[key].pj++;
                        if (t.win) teamMap[key].pg++;
                        teamMap[key].gf += t.gf;
                        teamMap[key].ga += t.ga;
                    });
                });

                const topTeams = Object.values(teamMap)
                    .sort((a, b) => (b.pg - a.pg) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf))
                    .slice(0, 10);

                if (topTeams.length) {
                    y = drawSubHeader(doc, 'Top Parejas por Rendimiento', y);
                    doc.autoTable({
                        startY: y,
                        head: [['#', 'Pareja', 'Categoría', 'PJ', 'PG', 'GF', 'GC', 'DIF']],
                        body: topTeams.map((t, i) => [
                            `${i + 1}º`,
                            t.name,
                            t.cat || '-',
                            t.pj,
                            t.pg,
                            t.gf,
                            t.ga,
                            (t.gf - t.ga > 0 ? `+${t.gf - t.ga}` : `${t.gf - t.ga}`)
                        ]),
                        styles: { fontSize: 8, cellPadding: 2, halign: 'center' },
                        columnStyles: { 1: { halign: 'left', fontStyle: 'bold' } },
                        headStyles: { fillColor: BRAND_NAVY, textColor: 255 },
                        alternateRowStyles: { fillColor: BRAND_LIGHT },
                        margin: { left: 14, right: 14 }
                    });
                    y = doc.lastAutoTable.finalY + 10;
                }
            }

            // 6. NORMATIVA OFICIAL
            if (options.sections.rules) {
                if (y > 60 && !options.onlyRules) {
                    doc.addPage();
                    y = 20;
                }
                const rulesHeaderTitle = options.onlyRules ? 'NORMATIVA OFICIAL DEL TORNEO' : '6. Normativa Oficial del Torneo';
                y = drawSectionHeader(doc, rulesHeaderTitle, y);

                OFFICIAL_RULES.forEach(sec => {
                    y = ensureSpace(doc, y, 24);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(9.5);
                    doc.setTextColor(...BRAND_SKY);
                    doc.text(`${sec.num}. ${sec.title}`, 14, y);
                    y += 4.5;

                    sec.items.forEach(([label, text]) => {
                        const wrapped = doc.splitTextToSize(`${label}: ${text}`, pageWidth - 32);
                        y = ensureSpace(doc, y, wrapped.length * 4.4 + 3);
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(8.5);
                        doc.setTextColor(30, 41, 59);
                        doc.text('•', 16, y);
                        doc.text(wrapped, 20, y);
                        y += wrapped.length * 4.2 + 1.8;
                    });
                    y += 2.5;
                });
            }

            addFooters(doc, logoData, dynamicSponsorsStrip);

            const dateSlug = new Date().toISOString().slice(0, 10);
            const teamSlug = options.teamFilter ? `_${options.teamFilter.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 24)}` : '';
            const sectionSlug = options.sectionSlug ? `_${options.sectionSlug}` : '';
            const filename = options.onlyRules
                ? `Normativa_Oficial_Somospadel_BCN_${dateSlug}.pdf`
                : `Torneo_Somospadel_BCN${sectionSlug}_${options.category === 'ALL' ? 'Completo' : options.category.replace(/\s+/g, '_')}${teamSlug}_${dateSlug}.pdf`;

            doc.save(filename);

            if (typeof showToast === 'function') {
                showToast('PDF descargado correctamente', 'success');
            }
            closePdfExportModal();
        } catch (err) {
            console.error('Error generando PDF:', err);
            if (typeof showToast === 'function') {
                showToast('Ocurrió un error al generar el PDF.', 'error');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
        }
    }

    function generateTournamentPdf() {
        const category = (document.getElementById('pdf-category-select') || {}).value || 'ALL';
        const onlyMyTeam = !!document.getElementById('pdf-only-my-team')?.checked;
        const myTeam = onlyMyTeam ? (localStorage.getItem('somospadel_my_team') || '').trim() : '';
        const sections = {
            schedule: !!document.getElementById('pdf-sec-schedule')?.checked,
            standings: !!document.getElementById('pdf-sec-standings')?.checked,
            results: !!document.getElementById('pdf-sec-results')?.checked,
            playoffs: !!document.getElementById('pdf-sec-playoffs')?.checked,
            stats: !!document.getElementById('pdf-sec-stats')?.checked,
            rules: !!document.getElementById('pdf-sec-rules')?.checked
        };

        if (!Object.values(sections).some(Boolean)) {
            if (typeof showToast === 'function') {
                showToast('Selecciona al menos una sección para descargar.', 'warning');
            }
            return;
        }

        const onlyRules = sections.rules && !sections.schedule && !sections.standings && !sections.results && !sections.playoffs && !sections.stats;
        buildAndSavePdf({
            category,
            teamFilter: myTeam,
            sections,
            onlyRules,
            subtitle: onlyRules ? 'Normativa Oficial y Reglamento de Competición' : 'Resultados, Clasificación, Eliminatorias, Estadísticas y Programación'
        });
    }

    function downloadSectionPdf(sectionKey) {
        const myTeam = (localStorage.getItem('somospadel_my_team') || '').trim();
        let category = 'ALL';
        let teamFilter = '';

        // Detectar filtro activo en la sección actual (espectador o pareja filtrada)
        if (sectionKey === 'schedule') {
            if (typeof activeScheduleCat !== 'undefined' && activeScheduleCat && activeScheduleCat !== 'ALL') category = activeScheduleCat;
            const searchVal = (document.getElementById('schedule-search-input')?.value || '').trim();
            if (searchVal) teamFilter = searchVal;
            else if (typeof scheduleOnlyMyTeam !== 'undefined' && scheduleOnlyMyTeam && myTeam) teamFilter = myTeam;
        } else if (sectionKey === 'standings') {
            if (typeof activeStandingsCat !== 'undefined' && activeStandingsCat) category = activeStandingsCat;
            const searchVal = (document.getElementById('standings-search')?.value || '').trim();
            if (searchVal) teamFilter = searchVal;
        } else if (sectionKey === 'results') {
            if (typeof activeMatchesCat !== 'undefined' && activeMatchesCat) category = activeMatchesCat;
            const searchVal = (document.getElementById('matches-search')?.value || '').trim();
            if (searchVal) teamFilter = searchVal;
        } else if (sectionKey === 'playoffs') {
            if (typeof activePlayoffCat !== 'undefined' && activePlayoffCat) category = activePlayoffCat;
        } else if (sectionKey === 'stats') {
            if (typeof activeStatsCat !== 'undefined' && activeStatsCat) category = activeStatsCat;
        }

        const titles = {
            schedule: 'Programación y Horarios',
            standings: 'Clasificación Oficial',
            results: 'Resultados de Partidos',
            playoffs: 'Cuadro de Eliminatorias',
            stats: 'Estadísticas del Torneo'
        };

        const sections = {
            schedule: sectionKey === 'schedule',
            standings: sectionKey === 'standings',
            results: sectionKey === 'results',
            playoffs: sectionKey === 'playoffs',
            stats: sectionKey === 'stats',
            rules: false
        };

        buildAndSavePdf({
            category,
            teamFilter,
            sectionSlug: sectionKey,
            sections,
            onlyRules: false,
            subtitle: titles[sectionKey] || 'Informe Oficial del Torneo'
        });
    }

    function downloadNormativaPdfOnly() {
        buildAndSavePdf({
            category: 'ALL',
            onlyRules: true,
            subtitle: 'Normativa Oficial y Reglamento de Competición',
            sections: {
                schedule: false,
                standings: false,
                results: false,
                playoffs: false,
                stats: false,
                rules: true
            }
        });
    }

    window.openPdfExportModal = openPdfExportModal;
    window.closePdfExportModal = closePdfExportModal;
    window.toggleAllPdfSections = toggleAllPdfSections;
    window.generateTournamentPdf = generateTournamentPdf;
    window.downloadSectionPdf = downloadSectionPdf;
    window.downloadNormativaPdfOnly = downloadNormativaPdfOnly;
})();
