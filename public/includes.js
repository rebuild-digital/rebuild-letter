/**
 * includes.js - Dynamic rebuild.net header and footer loader
 * Fetches header/footer from rebuild.net includes endpoints
 */

(async function () {
  'use strict';

  const REBUILD_BASE_URL = 'https://www.rebuild.net';

  /**
   * Fetch and inject header from rebuild.net
   */
  async function loadHeader() {
    try {
      const response = await fetch(`${REBUILD_BASE_URL}/includes/header.html`);
      if (response.ok) {
        const headerHTML = await response.text();
        const placeholder = document.getElementById('rebuild-header-placeholder');
        if (placeholder) {
          // Inject raw HTML - rebuild.net includes come with their own Tailwind styles
          placeholder.innerHTML = headerHTML;

          // Load rebuild.net's CSS dynamically
          if (!document.getElementById('rebuild-net-styles')) {
            const link = document.createElement('link');
            link.id = 'rebuild-net-styles';
            link.rel = 'stylesheet';
            link.href = 'https://www.rebuild.net/styles/main.css';
            document.head.appendChild(link);
          }
        }
      } else {
        console.warn('Failed to load rebuild.net header:', response.status);
      }
    } catch (error) {
      console.error('Failed to load rebuild.net header:', error);
    }
  }

  /**
   * Fetch and inject footer from rebuild.net
   */
  async function loadFooter() {
    try {
      const response = await fetch(`${REBUILD_BASE_URL}/includes/footer.html`);
      if (response.ok) {
        const footerHTML = await response.text();
        const placeholder = document.getElementById('rebuild-footer-placeholder');
        if (placeholder) {
          placeholder.innerHTML = footerHTML;
        }
      } else {
        console.warn('Failed to load rebuild.net footer:', response.status);
      }
    } catch (error) {
      console.error('Failed to load rebuild.net footer:', error);
    }
  }

  // Load both header and footer
  await Promise.all([loadHeader(), loadFooter()]);

})();
