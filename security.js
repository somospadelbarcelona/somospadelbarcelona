/**
 * SOMOSPADEL - Utilidades de Seguridad Front-end
 * Sanitización XSS y protección anti-clickjacking (sin trampas que afecten al rendimiento)
 */
(function () {
    'use strict';

    // Protección anti-iframe (clickjacking)
    try {
        if (window.top !== window.self) {
            window.top.location = window.self.location;
        }
    } catch (_) {
        // Bloqueado por política cross-origin del iframe padre
    }

    // Helper global para escapar texto antes de inyectar en HTML (prevención XSS)
    window.escapeHtml = function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };
})();
