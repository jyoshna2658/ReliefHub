/**
 * SMS Adapter Interface & Mock Implementation (Twilio compatible)
 * 
 * To replace with real Twilio:
 * 1. Install twilio: `npm install twilio`
 * 2. Set environment variables: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
 * 3. Use Twilio client:
 *    const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
 *    return twilio.messages.create({ to, from: process.env.TWILIO_PHONE_NUMBER, body });
 */

class SmsAdapter {
  constructor() {
    this.sentLog = [];
  }

  /**
   * Send an SMS alert or notification
   * @param {Object} options
   * @param {string} options.to - Recipient phone number e.g. "+919876543210"
   * @param {string} options.body - Text message body
   * @param {string} [options.from] - Sender ID
   * @returns {Promise<{ success: boolean, messageId: string, timestamp: string }>}
   */
  async sendSms({ to, body, from = 'ReliefHub' }) {
    const messageId = `SM_MOCK_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const record = {
      messageId,
      to,
      from,
      body,
      timestamp: new Date().toISOString(),
      status: 'DELIVERED'
    };

    this.sentLog.unshift(record);
    if (this.sentLog.length > 100) this.sentLog.pop(); // Keep last 100

    console.log(`[SMS Adapter MOCK] Sent to: ${to} | Body: "${body}"`);

    return {
      success: true,
      messageId,
      timestamp: record.timestamp
    };
  }

  /**
   * Send broadcast to multiple phone numbers
   */
  async broadcast({ phoneNumbers, body }) {
    const results = [];
    for (const phone of phoneNumbers) {
      const res = await this.sendSms({ to: phone, body });
      results.push(res);
    }
    return results;
  }

  getHistory() {
    return this.sentLog;
  }

  clearHistory() {
    this.sentLog = [];
  }
}

const smsAdapter = new SmsAdapter();

module.exports = {
  smsAdapter,
  SmsAdapter
};
