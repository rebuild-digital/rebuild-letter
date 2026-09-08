/**
 * app.js — The Rebuild Letter
 * Client-side logic:
 *   1. Deep-linkable section anchors
 *   2. Privacy panel toggle
 *   3. Form submission with email verification
 *   4. Post-signature confirmation + download share image
 *   5. Verification banner
 *   6. Signatures wall (paginated, verified only)
 */

(function () {
  'use strict';

  // -------------------------------------------------------
  // Config
  // -------------------------------------------------------
  const SITE_URL = 'https://letter.rebuild.net';
  const API_BASE = '/api';

  const NAME_FUNCTION_WORDS = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'am',
    'i', 'we', 'you', 'they', 'he', 'she', 'it',
    'my', 'your', 'our', 'this', 'that',
    'for', 'and', 'but', 'or', 'not',
    'do', 'does', 'did', 'have', 'has', 'will', 'can',
    'should', 'must', 'would', 'could',
    'please', 'stop', 'help', 'need', 'want',
    'let', 'make', 'take', 'give',
  ]);

  function validateName(name) {
    if (name.length < 2) {
      return 'The name you\'ve entered must be at least 2 characters.';
    }
    if (name.length > 60) {
      return 'The name you\'re using must be 60 characters or fewer. Your first name on its own works too.';
    }
    if (!/^[\p{L}\s'.-]+$/u.test(name)) {
      return 'The name you\'ve entered can only contain letters, spaces, hyphens, apostrophes, and dots.';
    }
    if (/(.)\1{3,}/.test(name)) {
      return 'The name you\'ve entered doesn\'t look quite right. Try using just your first or last name.';
    }
    const words = name.split(/\s+/);
    if (words.length > 8) {
      return 'The name you\'ve entered has too many words. Your first name on its own works too.';
    }
    if (words.some(function (w) { return w.length > 20; })) {
      return 'The name you\'ve entered doesn\'t look quite right. Try using just your first or last name.';
    }
    var count = words.filter(function (w) { return NAME_FUNCTION_WORDS.has(w.toLowerCase()); }).length;
    if (count >= 2) {
      return 'It looks like you\'ve entered a message rather than a name. Your first name on its own works too.';
    }
    return null;
  }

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
  // 3. Form submission with validation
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

  const fieldName = document.getElementById('field-name');
  const fieldEmail = document.getElementById('field-email');
  const fieldConsent = document.getElementById('field-consent');

  function updateSubmitState() {
    if (!submitBtn) return;
    const filled = fieldName && fieldName.value.trim().length > 0
      && fieldEmail && fieldEmail.value.trim().length > 0
      && fieldConsent && fieldConsent.checked;
    submitBtn.disabled = !filled;
  }

  if (fieldName) fieldName.addEventListener('input', updateSubmitState);
  if (fieldEmail) fieldEmail.addEventListener('input', updateSubmitState);
  if (fieldConsent) fieldConsent.addEventListener('change', updateSubmitState);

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

      const nameError = validateName(name);
      if (nameError) {
        showError(nameError);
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
  // 4. Post-signature confirmation
  // -------------------------------------------------------
  function showConfirmation(sig, email) {
    const formContainer = document.getElementById('form-container');
    const confirmation = document.getElementById('confirmation');

    // Update content
    document.getElementById('confirm-name').textContent = sig.name;
    document.getElementById('confirm-email').textContent = email;

    // Set up share image preview and download
    const signatureId = sig.id;
    const shareImageUrl = `${API_BASE}/share-image?id=${signatureId}`;

    // Update preview image
    const previewImg = document.getElementById('share-preview');
    previewImg.src = shareImageUrl;

    // Set download button
    const downloadBtn = document.getElementById('download-share-image');
    downloadBtn.href = shareImageUrl;
    const safeName = sig.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();
    downloadBtn.download = `rebuild-letter-${safeName}.png`;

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
  // 5. Signatures wall
  // -------------------------------------------------------
  const sigCountEl = document.getElementById('sig-count');
  const sigLabelEl = document.getElementById('sig-label');
  const sigList = document.getElementById('signatures-list');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const wallEmpty = document.getElementById('wall-empty');
  const wallLoading = document.getElementById('wall-loading');

  let wallOffset = 0;
  const WALL_LIMIT = 50;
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

      // Update proof section count
      var proofCount = document.getElementById('proof-sig-count');
      if (proofCount) proofCount.textContent = totalCount.toLocaleString('en-GB');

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

        // Co-creator badge (before name, if applicable)
        if (sig.coCreator) {
          const badge = document.createElement('span');
          badge.className = 'co-creator-badge';
          badge.textContent = 'Co-Creator';
          badge.setAttribute('aria-label', 'Co-creator of The Rebuild Letter');
          li.appendChild(badge);
        }

        // Name
        const nameEl = document.createElement('p');
        nameEl.className = 'sig-name';
        nameEl.textContent = sig.name;
        li.appendChild(nameEl);

        sigList.appendChild(li);
      });

      wallOffset = offset + sigs.length;

      // Show "load more" if there are more signatures
      const hasMore = sigs.length === WALL_LIMIT;

      if (hasMore) {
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

})();
