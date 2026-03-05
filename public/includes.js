/**
 * includes.js - Dynamic rebuild.net header and footer loader
 * Fetches header/footer from rebuild.net includes endpoints
 */

(async function () {
  'use strict';

  const REBUILD_BASE_URL = 'https://www.rebuild.net';

  /**
   * Initialize mobile menu functionality
   */
  function initMobileMenu() {
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const menuClose = document.getElementById('mobile-menu-close');
    const mobileMenu = document.getElementById('mobile-menu');

    if (!menuToggle || !menuClose || !mobileMenu) return;

    // Open menu
    menuToggle.addEventListener('click', () => {
      mobileMenu.classList.remove('hidden');
      mobileMenu.setAttribute('aria-hidden', 'false');
      menuToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; // Prevent scrolling
    });

    // Close menu
    menuClose.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
      mobileMenu.setAttribute('aria-hidden', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; // Restore scrolling
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
        mobileMenu.classList.add('hidden');
        mobileMenu.setAttribute('aria-hidden', 'true');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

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

          // Initialize mobile menu after header is loaded
          initMobileMenu();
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
