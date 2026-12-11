const { getEnv } = require('../config/env');

/**
 * Abstraction layer for future WhatsApp Business Cloud API integration.
 * Currently click-to-chat (wa.me) is the active ordering flow so customers
 * press Send themselves. When WHATSAPP_CLOUD_API_TOKEN & PHONE_NUMBER_ID
 * are configured, automated template/text notifications can be sent here.
 */
async function sendCloudApiOrderNotification({ toPhone, textBody, settings }) {
  const { whatsappCloud } = getEnv();
  const isCloudConfigured = Boolean(
    settings?.whatsappConfig?.cloudApiEnabled &&
      whatsappCloud.token &&
      (settings.whatsappConfig.phoneNumberId || whatsappCloud.phoneNumberId)
  );

  if (!isCloudConfigured) {
    return {
      sent: false,
      mode: 'click_to_chat',
      reason: 'WhatsApp Cloud API not enabled; using wa.me click-to-chat flow.',
    };
  }

  const phoneNumberId = settings.whatsappConfig.phoneNumberId || whatsappCloud.phoneNumberId;
  const endpoint = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${whatsappCloud.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: toPhone,
      type: 'text',
      text: { body: textBody },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`WhatsApp Cloud API error: ${errText}`);
  }

  const data = await response.json();
  return {
    sent: true,
    mode: 'cloud_api',
    messageId: data?.messages?.[0]?.id || null,
  };
}

module.exports = {
  sendCloudApiOrderNotification,
};
