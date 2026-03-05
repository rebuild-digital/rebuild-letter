/**
 * includes.js - Fetch shared header/footer from rebuild.net
 * Server-Side Includes (SSI) approach for consistent navigation across sites
 */

(function () {
  'use strict';

  const REBUILD_NET_BASE = 'https://rebuild.net';

  /**
   * Header HTML template with absolute URLs
   */
  const HEADER_HTML = `
    <header class="rebuild-header">
      <a href="${REBUILD_NET_BASE}/"><img src="${REBUILD_NET_BASE}/assets/images/logo.svg" alt="Rebuild logo." /></a>
      <nav class="rebuild-nav">
        <ul>
          <li><a href="${REBUILD_NET_BASE}/journey/">Journey</a></li>
          <li><a href="${REBUILD_NET_BASE}/directory/">Directory</a></li>
          <li><a href="${REBUILD_NET_BASE}/tools/">Tools</a></li>
          <li><a href="${REBUILD_NET_BASE}/insights/">Insights</a></li>
          <li><a href="${REBUILD_NET_BASE}/people/">People</a></li>
          <li><a href="${REBUILD_NET_BASE}/about/">About</a></li>
          <li><a href="${REBUILD_NET_BASE}/get-in-touch/">Get in touch</a></li>
        </ul>
      </nav>
    </header>
  `;

  /**
   * Footer HTML template with absolute URLs
   */
  const FOOTER_HTML = `
    <footer class="rebuild-footer">
      <img src="${REBUILD_NET_BASE}/assets/images/logo.svg" alt="Rebuild logo." />
      <p>Twelve months to rebuild European social platforms.</p>

      <nav class="rebuild-footer-nav">
        <ul>
          <li><a href="${REBUILD_NET_BASE}/journey/">Journey</a></li>
          <li><a href="${REBUILD_NET_BASE}/directory/">Directory</a></li>
          <li><a href="${REBUILD_NET_BASE}/tools/">Tools</a></li>
          <li><a href="${REBUILD_NET_BASE}/insights/">Insights</a></li>
          <li><a href="${REBUILD_NET_BASE}/people/">People</a></li>
          <li><a href="${REBUILD_NET_BASE}/about/">About</a></li>
          <li><a href="${REBUILD_NET_BASE}/get-in-touch/">Get in touch</a></li>
          <li><a href="${REBUILD_NET_BASE}/open-positions/">Open positions</a></li>
          <li><a href="${REBUILD_NET_BASE}/privacy/">Privacy</a></li>
          <li><a href="${REBUILD_NET_BASE}/changelog/">Changelog</a></li>
        </ul>
      </nav>

      <p class="rebuild-footer-copyright">© Rebuild All rights reserved.</p>
    </footer>
  `;

  /**
   * Inject header into placeholder
   */
  function injectHeader() {
    const placeholder = document.getElementById('rebuild-header-placeholder');
    if (placeholder) {
      placeholder.innerHTML = HEADER_HTML;
    }
  }

  /**
   * Inject footer into placeholder
   */
  function injectFooter() {
    const placeholder = document.getElementById('rebuild-footer-placeholder');
    if (placeholder) {
      placeholder.innerHTML = FOOTER_HTML;
    }
  }

  /**
   * Initialize on DOM ready
   */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectHeader();
      injectFooter();
    });
  } else {
    injectHeader();
    injectFooter();
  }

})();
