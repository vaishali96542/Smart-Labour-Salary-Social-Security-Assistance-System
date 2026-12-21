import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'ivr-webhook-endpoint',
      configureServer(server) {
        server.middlewares.use('/api/ivr/webhook', (req, res) => {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            let parsed = {};
            try {
              if (body) parsed = JSON.parse(body);
            } catch (e) {
              try {
                parsed = Object.fromEntries(new URLSearchParams(body));
              } catch (_) {}
            }

            const digits = parsed.Digits || parsed.digits || '0';
            const from = parsed.From || parsed.from || '+919876543210';
            const callSid = parsed.CallSid || parsed.callSid || 'CALL_' + Date.now();

            // Check if caller wants JSON
            if (req.headers.accept && req.headers.accept.includes('application/json')) {
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  status: 'OK',
                  route: '/api/ivr/webhook',
                  digits,
                  from,
                  callSid,
                  tollFree: '1800-180-LABOUR (+9118001805226)',
                  gatewayReady: true,
                  env: {
                    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || 'AC_PLACEHOLDER_DEMO',
                    IVR_PHONE_NUMBER: process.env.IVR_PHONE_NUMBER || '+9118001805226',
                  },
                })
              );
              return;
            }

            // Return standard TwiML XML
            res.setHeader('Content-Type', 'application/xml; charset=utf-8');
            res.end(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="hi-IN" voice="Polly.Aditi">नमस्ते! यह स्मार्ट लेबर 1800-180-LABOUR आईवीआर सिस्टम है।</Say>
  <Gather numDigits="1" action="/api/ivr/webhook" method="POST" timeout="10">
    <Say language="hi-IN" voice="Polly.Aditi">नेट सैलरी के लिए 1 दबाएं, हाजिरी के लिए 2 दबाएं, पीएफ बैलेंस के लिए 3 दबाएं, या एचआर सहायता के लिए 9 दबाएं।</Say>
  </Gather>
</Response>`);
          });
        });
      },
    },
  ],
  server: {
    port: 3000,
    open: true,
  },
});
