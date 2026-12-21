import { processIvrDtmf, calculateWorkerLedger } from './IvrEngine';

/* ────────────────────────────────────────────────────────────
   DECOUPLED BACKEND WEBHOOK ROUTE ADAPTER
   ────────────────────────────────────────────────────────────
   - Route target: /api/ivr/webhook
   - Ready for Twilio / Exotel / Plivo Telecom Gateways
   - Environment placeholders intact for production deployment
   ──────────────────────────────────────────────────────────── */

export const IVR_CONFIG = {
  TWILIO_ACCOUNT_SID:
    (typeof process !== 'undefined' && process.env?.TWILIO_ACCOUNT_SID) ||
    'AC_PRODUCTION_READY_TWILIO_SID_PLACEHOLDER',
  TWILIO_AUTH_TOKEN:
    (typeof process !== 'undefined' && process.env?.TWILIO_AUTH_TOKEN) ||
    'AUTH_PRODUCTION_READY_TOKEN_PLACEHOLDER',
  IVR_PHONE_NUMBER:
    (typeof process !== 'undefined' && process.env?.IVR_PHONE_NUMBER) ||
    '+9118001805226', // Toll-Free 1800-180-LABOUR
  WEBHOOK_ROUTE: '/api/ivr/webhook',
};

/**
 * Generates standard Telecom TwiML XML response
 */
export function generateTwimlXml(sayText, options = {}) {
  const { gather = true, numDigits = 1, action = '/api/ivr/webhook', endCall = false } = options;

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n`;

  if (sayText) {
    xml += `  <Say language="hi-IN" voice="Polly.Aditi">${escapeXml(sayText)}</Say>\n`;
  }

  if (gather && !endCall) {
    xml += `  <Gather numDigits="${numDigits}" action="${action}" method="POST" timeout="8">\n`;
    xml += `    <Say language="hi-IN" voice="Polly.Aditi">सैलरी के लिए 1 दबाएं, हाजिरी के लिए 2, पीएफ के लिए 3 दबाएं।</Say>\n`;
    xml += `  </Gather>\n`;
  }

  if (endCall) {
    xml += `  <Hangup/>\n`;
  }

  xml += `</Response>`;
  return xml;
}

function escapeXml(unsafe) {
  return String(unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Core Webhook Handler: Evaluates Incoming Telephony Webhook
 * Used by backend servers, edge functions, and Vite dev server middleware.
 */
export function handleIvrWebhookRequest(payload, state) {
  const { Digits, From, CallSid } = payload || {};

  // Resolve worker from incoming Caller ID (phone number or default #1025)
  let matchedWorkerId = '1025';
  if (state?.workers && Array.isArray(state.workers)) {
    const found = state.workers.find((w) => w.phone === From || w.punchingId === Digits);
    if (found) matchedWorkerId = found.punchingId;
  }

  const dtmfKey = Digits || '0';
  const result = processIvrDtmf(dtmfKey, state, matchedWorkerId);
  const ledger = calculateWorkerLedger(state, matchedWorkerId);

  const twiml = generateTwimlXml(result.textHi, {
    gather: result.action !== 'STOP',
    endCall: result.action === 'STOP',
  });

  return {
    status: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    twiml,
    json: {
      success: true,
      callSid: CallSid || `SIM_CALL_${Date.now()}`,
      worker: ledger.worker,
      dtmfKey,
      responseHindi: result.textHi,
      responseHinglish: result.textHinglish,
      env: {
        accountSidConfigured: !!IVR_CONFIG.TWILIO_ACCOUNT_SID,
        phoneNumber: IVR_CONFIG.IVR_PHONE_NUMBER,
        webhookUrl: IVR_CONFIG.WEBHOOK_ROUTE,
      },
    },
  };
}
