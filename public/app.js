/**
 * app.js — The Rebuild Letter
 * Client-side logic:
 *   1. Deep-linkable section anchors
 *   2. Signature pad setup
 *   3. Privacy panel toggle
 *   4. Form submission with email verification
 *   5. Post-signature confirmation + download share image
 *   6. Verification banner
 *   7. Signatures wall (paginated, verified only)
 *   8. GDPR deletion form
 */

(function () {
  'use strict';

  // -------------------------------------------------------
  // Config
  // -------------------------------------------------------
  const SITE_URL = 'https://letter.rebuild.net';
  const API_BASE = '/api';

  // -------------------------------------------------------
  // 1. Deep-linkable anchors — copy link on icon click
  // -------------------------------------------------------
  document.querySelectorAll('.anchor-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href');
      const url = window.location.origin + window.location.pathname + href;
      navigator.clipboard.writeText(url).catch(() => {});
      window.location.hash = href;
    });
  });

  // -------------------------------------------------------
  // 2. Privacy panel toggle
  // -------------------------------------------------------
  const privacyToggle = document.getElementById('privacy-toggle');
  const privacyDetails = document.getElementById('privacy-details');

  if (privacyToggle && privacyDetails) {
    privacyToggle.addEventListener('click', () => {
      const expanded = privacyToggle.getAttribute('aria-expanded') === 'true';
      privacyToggle.setAttribute('aria-expanded', String(!expanded));
      privacyDetails.hidden = expanded;
      privacyDetails.setAttribute('aria-hidden', String(expanded));
    });
  }

  // -------------------------------------------------------
  // 3. Signature preview (text-based)
  // -------------------------------------------------------
  const nameInput = document.getElementById('field-name');
  const signaturePreview = document.getElementById('signature-preview-text');

  if (nameInput && signaturePreview) {
    nameInput.addEventListener('input', () => {
      const name = nameInput.value.trim();
      signaturePreview.textContent = name || 'Your Name';
    });
  }

  // -------------------------------------------------------
  // 4. Form submission with validation
  // -------------------------------------------------------
  const form = document.getElementById('signature-form');
  const submitBtn = document.getElementById('submit-btn');
  const formError = document.getElementById('form-error');

  function showError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign the letter';
  }

  function clearError() {
    formError.hidden = true;
    formError.textContent = '';
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const consent = document.getElementById('field-consent').checked;
      if (!consent) {
        showError('Please check the consent box to sign the letter.');
        return;
      }

      const name = document.getElementById('field-name').value.trim();
      const email = document.getElementById('field-email').value.trim();

      if (!name) {
        showError('Please enter your name.');
        return;
      }

      // Validate name format (letters, spaces, hyphens, apostrophes, dots)
      if (!/^[\p{L}\s'.-]+$/u.test(name)) {
        showError('Please enter a valid name (letters, spaces, hyphens, apostrophes, and dots only).');
        return;
      }

      if (name.length < 2) {
        showError('Name must be at least 2 characters.');
        return;
      }

      if (!email) {
        showError('Please enter your email address.');
        return;
      }

      // Validate email format
      const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
      if (!emailRegex.test(email) || email.includes('..')) {
        showError('Please enter a valid email address.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing…';

      const payload = {
        name,
        email,
        consent: true,
      };

      try {
        const res = await fetch(`${API_BASE}/sign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok) {
          showError(data.error || 'Something went wrong. Please try again.');
          return;
        }

        // Success — show confirmation
        showConfirmation(data, email);

        // Refresh the signatures wall
        resetWall();
        loadSignatures(0);

      } catch (err) {
        showError('Network error. Please check your connection and try again.');
      }
    });
  }

  // -------------------------------------------------------
  // 5. Post-signature confirmation
  // -------------------------------------------------------
  function showConfirmation(sig, email) {
    const formContainer = document.getElementById('form-container');
    const confirmation = document.getElementById('confirmation');

    // Update content
    document.getElementById('confirm-name').textContent = sig.name;
    document.getElementById('confirm-email').textContent = email;

    // Template state management
    let currentTemplate = 1; // Default template 1
    const signatureId = sig.id;

    function updatePreviewAndDownload(templateNumber) {
      currentTemplate = templateNumber;

      // Update preview image
      const previewImg = document.getElementById('share-preview');
      previewImg.src = `${API_BASE}/share-image?id=${signatureId}&template=${templateNumber}`;

      // Update download button href
      const downloadBtn = document.getElementById('download-share-image');
      downloadBtn.href = `${API_BASE}/share-image?id=${signatureId}&template=${templateNumber}`;

      // Update active state on swatches
      document.querySelectorAll('.template-swatch').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.template) === templateNumber);
      });
    }

    // Initialize template selector event handlers
    const templateSwatches = document.querySelectorAll('.template-swatch');
    templateSwatches.forEach(swatch => {
      swatch.addEventListener('click', () => {
        updatePreviewAndDownload(parseInt(swatch.dataset.template));
      });
    });

    // Set download link filename
    const downloadBtn = document.getElementById('download-share-image');
    const safeName = sig.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();
    downloadBtn.download = `rebuild-letter-${safeName}.png`;

    // Set initial preview and active state
    updatePreviewAndDownload(currentTemplate);

    // Copy share URL button
    const copyBtn = document.getElementById('copy-share-url');
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(SITE_URL).then(() => {
        copyBtn.textContent = '✓ Link Copied!';
        setTimeout(() => {
          copyBtn.textContent = '🔗 Copy Share Link';
        }, 2000);
      }).catch(() => {
        alert('Failed to copy link');
      });
    });

    // Resend verification button
    const resendBtn = document.getElementById('resend-verification-btn');
    resendBtn.addEventListener('click', async () => {
      resendBtn.disabled = true;
      resendBtn.textContent = 'Sending…';

      try {
        const res = await fetch(`${API_BASE}/resend-verification`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();

        if (res.ok) {
          showBanner(data.message || 'Verification email resent!', 'success');
        } else {
          showBanner(data.error || 'Failed to resend email', 'error');
        }
      } catch (err) {
        showBanner('Network error', 'error');
      } finally {
        resendBtn.disabled = false;
        resendBtn.textContent = 'Resend verification email';
      }
    });

    // Hide form, show confirmation
    formContainer.hidden = true;
    confirmation.hidden = false;
    confirmation.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // -------------------------------------------------------
  // 6. Verification banner (check URL params on load)
  // -------------------------------------------------------
  const urlParams = new URLSearchParams(window.location.search);

  // Email verification status
  const verified = urlParams.get('verified');
  if (verified === 'success') {
    showBanner('✓ Your signature has been verified and is now public!', 'success');
    // Refresh wall to show new signature
    resetWall();
    loadSignatures(0);
  } else if (verified === 'expired' || verified === 'invalid') {
    showBanner('This verification link is invalid or expired.', 'error');
  } else if (verified === 'error') {
    showBanner('An error occurred during verification. Please try again.', 'error');
  }

  // Deletion status
  const deleted = urlParams.get('deleted');
  if (deleted === 'success') {
    showBanner('✓ Your data has been successfully deleted.', 'success');
    resetWall();
    loadSignatures(0);
  } else if (deleted === 'invalid' || deleted === 'notfound') {
    showBanner('This deletion link is invalid or expired.', 'error');
  } else if (deleted === 'error') {
    showBanner('An error occurred during deletion. Please try again.', 'error');
  }

  function showBanner(message, type) {
    const banner = document.getElementById('banner');
    banner.textContent = message;
    banner.className = `banner banner-${type}`;
    banner.hidden = false;

    // Auto-hide after 8 seconds
    setTimeout(() => {
      banner.hidden = true;
    }, 8000);
  }

  // -------------------------------------------------------
  // 7. Signatures wall
  // -------------------------------------------------------
  const sigCountEl = document.getElementById('sig-count');
  const sigLabelEl = document.getElementById('sig-label');
  const sigList = document.getElementById('signatures-list');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const wallEmpty = document.getElementById('wall-empty');
  const wallLoading = document.getElementById('wall-loading');

  let wallOffset = 0;
  const WALL_LIMIT = 20;
  let totalCount = 0;

  function resetWall() {
    wallOffset = 0;
    sigList.innerHTML = '';
    loadMoreBtn.hidden = true;
    wallEmpty.hidden = true;
    wallLoading.hidden = false;
  }

  async function loadSignatures(offset) {
    try {
      const res = await fetch(`${API_BASE}/signatures?limit=${WALL_LIMIT}&offset=${offset}`);
      const data = await res.json();

      wallLoading.hidden = true;

      totalCount = data.total || 0;

      // Only show count if 500+ signatures
      if (totalCount >= 500) {
        sigCountEl.textContent = totalCount.toLocaleString('en-GB') + ' ';
        sigLabelEl.textContent = 'signatures';
      } else {
        sigCountEl.textContent = '';
        sigLabelEl.textContent = 'Signatures';
      }

      const sigs = data.signatures || [];

      if (offset === 0 && sigs.length === 0) {
        wallEmpty.hidden = false;
        return;
      }

      sigs.forEach(sig => {
        const li = document.createElement('li');
        li.className = 'signature-item';

        // Signature image first (optional)
        if (sig.signatureBlobUrl) {
          const sigImgWrap = document.createElement('div');
          sigImgWrap.className = 'sig-image-wrap';

          const sigImg = document.createElement('img');
          sigImg.src = sig.signatureBlobUrl;
          sigImg.alt = `${sig.name}'s signature`;
          sigImg.className = 'sig-image';
          sigImg.loading = 'lazy';

          sigImgWrap.appendChild(sigImg);
          li.appendChild(sigImgWrap);
        }

        // Name with co-creator badge (after signature)
        const nameEl = document.createElement('p');
        nameEl.className = 'sig-name';
        nameEl.textContent = sig.name;

        if (sig.coCreator) {
          const badge = document.createElement('span');
          badge.className = 'co-creator-badge';
          badge.textContent = 'Co-Creator';
          badge.setAttribute('aria-label', 'Co-creator of The Rebuild Letter');
          nameEl.appendChild(document.createTextNode(' '));
          nameEl.appendChild(badge);
        }

        li.appendChild(nameEl);

        sigList.appendChild(li);
      });

      wallOffset = offset + sigs.length;

      // Show "load more" if there are more signatures
      if (sigs.length === WALL_LIMIT) {
        loadMoreBtn.hidden = false;
      } else {
        loadMoreBtn.hidden = true;
      }

    } catch (err) {
      wallLoading.hidden = true;
      console.error('Failed to load signatures:', err);
    }
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      loadMoreBtn.hidden = true;
      wallLoading.hidden = false;
      loadSignatures(wallOffset);
    });
  }

  // Load on page init
  loadSignatures(0);

})();
