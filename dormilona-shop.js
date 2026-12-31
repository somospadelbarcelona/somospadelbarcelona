/* ============================================================
   LA DORMILONA BRAND — POP-UP STORE / OUTLET CARPA CENTRAL
   ============================================================ */
(function () {
    'use strict';

    const DORMILONA_PRODUCTS = [
        {
            id: 'top-rosa',
            name: 'Icon Top',
            category: 'Tops',
            color: 'Rosa / Salmón',
            colorHex: '#f4a397',
            price: '19,90 €',
            oldPrice: '34,99 €',
            discount: '-43%',
            image: 'tienda-dormilona/top-rosa.jpg',
            sizes: [
                { size: 'S', qty: 2 },
                { size: 'L', qty: 2 }
            ]
        },
        {
            id: 'top-verde',
            name: 'Icon Top',
            category: 'Tops',
            color: 'Verde roto',
            colorHex: '#9ec5b5',
            price: '19,90 €',
            oldPrice: '34,99 €',
            discount: '-43%',
            image: 'tienda-dormilona/top-verde.jpg',
            sizes: [
                { size: 'XS', qty: 2 },
                { size: 'L', qty: 1 }
            ]
        },
        {
            id: 'top-negro',
            name: 'Icon Top',
            category: 'Tops',
            color: 'Negro',
            colorHex: '#111827',
            price: '19,90 €',
            oldPrice: '34,99 €',
            discount: '-43%',
            image: 'tienda-dormilona/top-negro.jpg',
            sizes: [
                { size: 'M', qty: 2 }
            ]
        },
        {
            id: 'mallas-icon',
            name: 'Mallas / Leggins Icon',
            category: 'Mallas',
            color: 'Negro',
            colorHex: '#111827',
            price: '19,90 €',
            oldPrice: '39,90 €',
            discount: '-50%',
            image: 'tienda-dormilona/mallas-icon.png',
            sizes: [
                { size: 'M', qty: 4 }
            ]
        },
        {
            id: 'camiseta-rosa',
            name: 'Camiseta Manga Corta Icon',
            category: 'Camisetas',
            color: 'Rosa / Salmón',
            colorHex: '#f4a397',
            price: '25 €',
            oldPrice: '32,99 €',
            discount: '-24%',
            image: 'tienda-dormilona/camiseta-rosa.jpg',
            sizes: [
                { size: 'S', qty: 1 },
                { size: 'L', qty: 2 }
            ]
        },
        {
            id: 'tirantes-negro',
            name: 'Camiseta Tirantes Icon',
            category: 'Camisetas',
            color: 'Negro',
            colorHex: '#111827',
            price: '19 €',
            oldPrice: '28,99 €',
            discount: '-34%',
            image: 'tienda-dormilona/tirantes-negro.jpg',
            sizes: [
                { size: 'M', qty: 2 },
                { size: 'L', qty: 3 }
            ]
        },
        {
            id: 'sudadera-blanca',
            name: 'Sudadera Icon',
            category: 'Sudaderas',
            color: 'Blanca / Crudo',
            colorHex: '#f3efe6',
            price: '30 €',
            oldPrice: '44,99 €',
            discount: '-33%',
            image: 'tienda-dormilona/sudadera-blanca.jpg',
            sizes: [
                { size: 'XL', qty: 1 },
                { size: '2XL', qty: 1 }
            ]
        },
        {
            id: 'sudadera-roja',
            name: 'Sudadera Icon',
            category: 'Sudaderas',
            color: 'Roja',
            colorHex: '#b91c1c',
            price: '30 €',
            oldPrice: '44,99 €',
            discount: '-33%',
            image: 'tienda-dormilona/sudadera-roja.jpg',
            sizes: [
                { size: '2XL', qty: 1 }
            ]
        }
    ];

    const ALL_SIZES = ['Todas', 'XS', 'S', 'M', 'L', 'XL', '2XL'];
    const ALL_CATS = ['Todo', 'Tops', 'Mallas', 'Camisetas', 'Sudaderas'];

    let selectedSize = 'Todas';
    let selectedCat = 'Todo';

    function getTotalUnits() {
        return DORMILONA_PRODUCTS.reduce(
            (sum, p) => sum + p.sizes.reduce((s, x) => s + x.qty, 0),
            0
        );
    }

    function renderPromoBanner() {
        const root = document.getElementById('dormilona-promo-slot');
        if (!root || root.dataset.rendered === '1') return;
        root.dataset.rendered = '1';

        const totalUnits = getTotalUnits();
        const previews = [
            DORMILONA_PRODUCTS[0],
            DORMILONA_PRODUCTS[3],
            DORMILONA_PRODUCTS[4],
            DORMILONA_PRODUCTS[6]
        ];

        root.innerHTML = `
            <div class="dormilona-promo-card" role="button" tabindex="0" onclick="openDormilonaShop()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDormilonaShop();}">
                <div class="dormilona-promo-top">
                    <div class="dormilona-brand-row">
                        <img src="logos-colaboradores/la-dormilona-brand.webp" alt="La Dormilona Brand" class="dormilona-brand-logo">
                        <span class="dormilona-badge"><i class="fas fa-sparkles"></i> Liquidación Carpa · Colección Femenina</span>
                    </div>
                    <span class="dormilona-price-hint">Desde 19 € · Hasta -50%</span>
                </div>
                <div class="dormilona-promo-body">
                    <div>
                        <h3 class="dormilona-promo-title">Pop-Up <span>La Dormilona Brand</span> en la Carpa</h3>
                        <p class="dormilona-promo-desc">
                            Tops, mallas, camisetas y sudaderas oficiales a <strong>precio de liquidación</strong> disponibles hoy en la Carpa de Organización. ¡Pruébatelas antes de que vuelen!
                        </p>
                        <div class="dormilona-promo-actions">
                            <button type="button" class="dormilona-cta-btn" onclick="event.stopPropagation(); openDormilonaShop();">
                                <i class="fas fa-shopping-bag"></i> Ver catálogo y tallas (${totalUnits} uds)
                            </button>
                        </div>
                    </div>
                    <div class="dormilona-preview-strip" aria-hidden="true">
                        ${previews.map(p => `
                            <div class="dormilona-preview-thumb">
                                <img src="${p.image}" alt="${p.name}" loading="lazy">
                                <div class="dormilona-preview-price">${p.price}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    function ensureModal() {
        let backdrop = document.getElementById('dormilona-shop-modal');
        if (backdrop) return backdrop;

        backdrop = document.createElement('div');
        backdrop.id = 'dormilona-shop-modal';
        backdrop.className = 'dormilona-modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-label', 'Catálogo La Dormilona Brand');
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeDormilonaShop();
        });

        backdrop.innerHTML = `
            <div class="dormilona-modal">
                <div class="dormilona-modal-header">
                    <div class="dormilona-modal-title-wrap">
                        <img src="logos-colaboradores/la-dormilona-brand.webp" alt="La Dormilona Brand" class="dormilona-brand-logo">
                        <div>
                            <h2 class="dormilona-modal-title">La Dormilona Brand · Liquidación Carpa</h2>
                            <div class="dormilona-modal-sub">Colección Femenina · Stock exclusivo en Carpa de Organización</div>
                        </div>
                    </div>
                    <button type="button" class="dormilona-modal-close" onclick="closeDormilonaShop()" aria-label="Cerrar catálogo">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="dormilona-filters-bar">
                    <div class="dormilona-filter-row" id="dormilona-cat-filters"></div>
                    <div class="dormilona-filter-row" id="dormilona-size-filters"></div>
                </div>

                <div class="dormilona-modal-body">
                    <div class="dormilona-grid" id="dormilona-products-grid"></div>
                </div>

                <div class="dormilona-modal-footer">
                    <div class="dormilona-footer-note">
                        <i class="fas fa-map-marker-alt" style="color:#be185d;"></i>
                        Pruébatelas y llévatelas directamente en la <strong>Carpa de Organización</strong> · Hasta fin de existencias.
                    </div>
                    <a href="https://www.ladormilonabrand.com/" target="_blank" rel="noopener noreferrer" class="dormilona-web-link">
                        <i class="fas fa-external-link-alt"></i> Ver web oficial
                    </a>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        return backdrop;
    }

    function renderFilters() {
        const catRow = document.getElementById('dormilona-cat-filters');
        const sizeRow = document.getElementById('dormilona-size-filters');
        if (!catRow || !sizeRow) return;

        catRow.innerHTML = `<span class="dormilona-filter-label">Prenda:</span>` +
            ALL_CATS.map(cat => `
                <button type="button" class="dormilona-chip ${selectedCat === cat ? 'active' : ''}" data-cat="${cat}">
                    ${cat}
                </button>
            `).join('');

        sizeRow.innerHTML = `<span class="dormilona-filter-label">Tu talla:</span>` +
            ALL_SIZES.map(sz => `
                <button type="button" class="dormilona-chip ${selectedSize === sz ? 'active' : ''}" data-size="${sz}">
                    ${sz}
                </button>
            `).join('');

        catRow.querySelectorAll('.dormilona-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedCat = btn.dataset.cat;
                renderFilters();
                renderGrid();
            });
        });

        sizeRow.querySelectorAll('.dormilona-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedSize = btn.dataset.size;
                renderFilters();
                renderGrid();
            });
        });
    }

    function renderGrid() {
        const grid = document.getElementById('dormilona-products-grid');
        if (!grid) return;

        const filtered = DORMILONA_PRODUCTS.filter(p => {
            const matchCat = selectedCat === 'Todo' || p.category === selectedCat;
            const matchSize = selectedSize === 'Todas' || p.sizes.some(s => s.size === selectedSize);
            return matchCat && matchSize;
        });

        if (filtered.length === 0) {
            grid.innerHTML = `<div class="dormilona-empty" style="grid-column: 1 / -1;">No quedan prendas con esa combinación de filtros. Prueba con otra talla o categoría.</div>`;
            return;
        }

        grid.innerHTML = filtered.map(p => {
            const totalItemStock = p.sizes.reduce((sum, s) => sum + s.qty, 0);
            return `
                <article class="dormilona-item-card">
                    <div class="dormilona-item-media">
                        <img src="${p.image}" alt="${p.name} ${p.color}" loading="lazy">
                        <span class="dormilona-discount-pill">${p.discount}</span>
                        <span class="dormilona-stock-pill">${totalItemStock} ${totalItemStock === 1 ? 'ud' : 'uds'}</span>
                    </div>
                    <div class="dormilona-item-info">
                        <h3 class="dormilona-item-name">${p.name}</h3>
                        <div class="dormilona-item-color">
                            <span class="dormilona-color-dot" style="background:${p.colorHex};"></span>
                            ${p.color}
                        </div>
                        <div class="dormilona-price-row">
                            <span class="dormilona-price-now">${p.price}</span>
                            <span class="dormilona-price-old">${p.oldPrice}</span>
                        </div>
                        <div class="dormilona-sizes-list">
                            ${p.sizes.map(s => `
                                <span class="dormilona-size-tag ${selectedSize === s.size ? 'highlight' : ''}">
                                    ${s.size} · ${s.qty} ${s.qty === 1 ? 'ud' : 'uds'}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    window.openDormilonaShop = function () {
        hideDormilonaToast();
        const backdrop = ensureModal();
        renderFilters();
        renderGrid();
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';
    };

    window.closeDormilonaShop = function () {
        const backdrop = document.getElementById('dormilona-shop-modal');
        if (backdrop) backdrop.classList.remove('open');
        document.body.style.overflow = '';
    };

    // ============================================================
    // POPUP PERIÓDICO EN RESULTADOS, CLASIFICACIÓN Y ELIMINATORIAS
    // (CATEGORÍAS FEMENINO Y MIXTO)
    // ============================================================
    const TOAST_COOLDOWN_MS = 150000; // 2,5 minutos entre avisos
    const TOAST_INITIAL_DELAY_MS = 3500; // 3,5 s tras entrar en Fem/Mix
    let lastToastShownAt = 0;
    let toastTimer = null;
    let toastAutoHideTimer = null;
    let toastProductIndex = 0;

    function isTargetFemOrMixView() {
        const tabMap = [
            { tabId: 'matches-tab', catId: 'matches-categories' },
            { tabId: 'standings-tab', catId: 'standings-categories' },
            { tabId: 'playoffs-tab', catId: 'playoffs-categories' }
        ];

        for (const item of tabMap) {
            const tabEl = document.getElementById(item.tabId);
            if (!tabEl) continue;
            const isVisible = tabEl.classList.contains('active-tab') || tabEl.style.display !== 'none';
            if (!isVisible) continue;

            const catContainer = document.getElementById(item.catId);
            if (!catContainer) continue;
            const activeBtn = catContainer.querySelector('.active, [aria-selected="true"]');
            if (activeBtn && /fem|mix/i.test(activeBtn.textContent || '')) {
                return true;
            }
        }
        return false;
    }

    function ensureToastEl() {
        let el = document.getElementById('dormilona-toast-popup');
        if (el) return el;

        el = document.createElement('div');
        el.id = 'dormilona-toast-popup';
        el.className = 'dormilona-toast-popup';
        el.setAttribute('role', 'region');
        el.setAttribute('aria-label', 'Promoción La Dormilona Brand en Carpa');
        document.body.appendChild(el);
        return el;
    }

    function hideDormilonaToast() {
        const el = document.getElementById('dormilona-toast-popup');
        if (el) el.classList.remove('visible');
        if (toastAutoHideTimer) {
            clearTimeout(toastAutoHideTimer);
            toastAutoHideTimer = null;
        }
    }

    function showDormilonaToast() {
        const modal = document.getElementById('dormilona-shop-modal');
        if (modal && modal.classList.contains('open')) return;
        if (!isTargetFemOrMixView()) return;

        const product = DORMILONA_PRODUCTS[toastProductIndex % DORMILONA_PRODUCTS.length];
        toastProductIndex++;
        lastToastShownAt = Date.now();

        const el = ensureToastEl();
        el.innerHTML = `
            <button type="button" class="dormilona-toast-close" aria-label="Cerrar aviso">
                <i class="fas fa-times"></i>
            </button>
            <img src="${product.image}" alt="${product.name}" class="dormilona-toast-thumb">
            <div class="dormilona-toast-content">
                <span class="dormilona-toast-kicker">✨ Solo hoy en la carpa</span>
                <h4 class="dormilona-toast-title">La Dormilona Brand · Liquidación</h4>
                <p class="dormilona-toast-text">
                    Tenemos <strong>${product.name} (${product.price})</strong> y más prendas femeninas en la Carpa de Organización durante el torneo de hoy.
                </p>
                <button type="button" class="dormilona-toast-btn">
                    <i class="fas fa-shopping-bag"></i> Ver prendas y tallas
                </button>
            </div>
        `;

        el.querySelector('.dormilona-toast-close').addEventListener('click', (e) => {
            e.stopPropagation();
            hideDormilonaToast();
        });
        el.querySelector('.dormilona-toast-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            openDormilonaShop();
        });

        requestAnimationFrame(() => el.classList.add('visible'));

        if (toastAutoHideTimer) clearTimeout(toastAutoHideTimer);
        toastAutoHideTimer = setTimeout(() => hideDormilonaToast(), 14000);
    }

    function checkAndScheduleToast(delayMs) {
        if (!isTargetFemOrMixView()) {
            hideDormilonaToast();
            return;
        }
        const now = Date.now();
        if (lastToastShownAt && (now - lastToastShownAt) < TOAST_COOLDOWN_MS) return;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastTimer = null;
            showDormilonaToast();
        }, delayMs);
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeDormilonaShop();
            hideDormilonaToast();
        }
    });

    function initDormilonaPromo() {
        renderPromoBanner();
        const hubContainer = document.getElementById('player-hub-container');
        if (hubContainer && window.MutationObserver) {
            const obs = new MutationObserver(() => renderPromoBanner());
            obs.observe(hubContainer, { childList: true, subtree: true });
        }

        // Detectar cambios de pestaña o categoría (Femenino / Mixto)
        document.addEventListener('click', () => {
            setTimeout(() => checkAndScheduleToast(TOAST_INITIAL_DELAY_MS), 250);
        });

        // Recordatorio periódico mientras permanezcan en Fem/Mix
        setInterval(() => checkAndScheduleToast(500), 15000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDormilonaPromo);
    } else {
        initDormilonaPromo();
    }
})();
