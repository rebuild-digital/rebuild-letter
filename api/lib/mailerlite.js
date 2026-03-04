/**
 * mailerlite.js - Mailerlite API integration
 * Adds subscribers to the general newsletter
 */

const MAILERLITE_API_KEY = process.env.MAILERLITE_API_KEY;
const MAILERLITE_GROUP_ID = process.env.MAILERLITE_GROUP_ID; // Optional: specific group/segment ID

/**
 * Add subscriber to Mailerlite general newsletter
 * @param {string} email - Subscriber email
 * @param {string} name - Subscriber name
 * @returns {Promise<void>}
 */
async function addSubscriber(email, name) {
  // Skip if API key not configured
  if (!MAILERLITE_API_KEY) {
    console.warn('Mailerlite API key not configured, skipping newsletter subscription');
    return;
  }

  try {
    const payload = {
      email,
      fields: {
        name
      }
    };

    // Add to specific group if configured
    if (MAILERLITE_GROUP_ID) {
      payload.groups = [MAILERLITE_GROUP_ID];
    }

    const response = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MAILERLITE_API_KEY}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    // Mailerlite returns 200 for success, 201 for new subscriber
    if (response.ok) {
      console.log(`Mailerlite: Subscriber added/updated - ${email}`);
      return;
    }

    // Handle specific error cases
    const errorData = await response.json().catch(() => ({}));

    // If subscriber already exists, that's fine
    if (response.status === 400 && errorData.message?.includes('already')) {
      console.log(`Mailerlite: Subscriber already exists - ${email}`);
      return;
    }

    // Log other errors but don't fail the request
    console.error('Mailerlite API error:', {
      status: response.status,
      error: errorData
    });
  } catch (err) {
    // Don't fail the signature submission if newsletter subscription fails
    console.error('Mailerlite subscription error:', err.message);
  }
}

module.exports = {
  addSubscriber
};
