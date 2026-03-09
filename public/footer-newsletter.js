/**
 * footer-newsletter.js - Handle newsletter form submission in footer
 * Prevents redirect and shows inline success/error messages
 */

(function() {
  'use strict';

  // Wait for footer to load
  function initFooterNewsletter() {
    const form = document.getElementById('footer-newsletter-form');
    const successMessage = document.getElementById('footer-newsletter-success');
    const errorMessage = document.getElementById('footer-newsletter-error');

    if (!form) {
      // Footer not loaded yet, try again in 500ms
      setTimeout(initFooterNewsletter, 500);
      return;
    }

    console.log('Footer newsletter form found, attaching handler');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Hide any existing messages
      if (successMessage) successMessage.classList.add('hidden');
      if (errorMessage) errorMessage.classList.add('hidden');

      // Get form data
      const formData = new FormData(form);

      // Validate required fields
      const email = formData.get('email');
      const interest = formData.get('interest');
      const consent = formData.get('consent');

      if (!email || !interest || !consent) {
        if (errorMessage) {
          errorMessage.querySelector('p').textContent = 'Please fill in all required fields.';
          errorMessage.classList.remove('hidden');
        }
        return;
      }

      // Disable submit button
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Subscribing...';

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new URLSearchParams(formData),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Show success message
          if (successMessage) {
            successMessage.classList.remove('hidden');
            // Auto-hide after 5 seconds
            setTimeout(() => {
              successMessage.classList.add('hidden');
            }, 5000);
          }
          // Reset form
          form.reset();
        } else {
          throw new Error(data.message || 'Subscription failed');
        }
      } catch (error) {
        console.error('Newsletter signup error:', error);
        if (errorMessage) {
          errorMessage.querySelector('p').textContent = error.message || 'Something went wrong. Please try again.';
          errorMessage.classList.remove('hidden');
          // Auto-hide after 5 seconds
          setTimeout(() => {
            errorMessage.classList.add('hidden');
          }, 5000);
        }
      } finally {
        // Re-enable submit button
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  // Start trying to initialize after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFooterNewsletter);
  } else {
    initFooterNewsletter();
  }
})();
