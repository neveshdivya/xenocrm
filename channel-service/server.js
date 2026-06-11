const http = require('http');

const PORT = process.env.PORT || 3001;

// Global logs store
const logs = [];

function addLog(campaignId, customerId, status, details = '') {
  const logEntry = {
    id: Math.random().toString(36).substring(2, 9),
    campaignId,
    customerId,
    status,
    details,
    timestamp: new Date().toISOString()
  };
  logs.unshift(logEntry);
  if (logs.length > 200) logs.pop(); // Keep last 200
  console.log(`[Simulator] Campaign ${campaignId} | Customer ${customerId} -> ${status} (${details})`);
}

// Utility to make callbacks to CRM
async function sendCallback(callbackUrl, payload) {
  try {
    const res = await fetch(callbackUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      console.error(`[Callback Error] Status: ${res.status} callbackUrl: ${callbackUrl}`);
    }
  } catch (err) {
    console.error(`[Callback Error] Failed to contact CRM: ${err.message}`);
  }
}

// Asynchronous simulation engine for a single customer
function simulateCustomerLifecycle(campaignId, customer, channel, callbackUrl) {
  const customerId = customer.id;
  const name = customer.name;

  // 1. Sent immediately
  setTimeout(async () => {
    addLog(campaignId, customerId, 'SENT', `Message sent via ${channel} to ${name}`);
    await sendCallback(callbackUrl, { campaignId, customerId, status: 'SENT' });

    // 2. Delivered or Failed (95% delivered, 5% failed)
    const deliverDelay = 1000 + Math.random() * 2000; // 1-3s
    setTimeout(async () => {
      const isDelivered = Math.random() > 0.05;

      if (!isDelivered) {
        // Retry simulation
        addLog(campaignId, customerId, 'RETRYING', `Delivery failed to ${name}. Retrying...`);
        
        setTimeout(async () => {
          const isRetrySuccessful = Math.random() > 0.5; // 50% success on retry
          if (isRetrySuccessful) {
            addLog(campaignId, customerId, 'DELIVERED', `Delivered on retry to ${name}`);
            await sendCallback(callbackUrl, { campaignId, customerId, status: 'DELIVERED' });
            triggerEngagementStages();
          } else {
            addLog(campaignId, customerId, 'FAILED', `Permanent delivery failure to ${name}`);
            await sendCallback(callbackUrl, { campaignId, customerId, status: 'FAILED', metadata: 'Network unreachable' });
          }
        }, 1500);
      } else {
        addLog(campaignId, customerId, 'DELIVERED', `Delivered to ${name}`);
        await sendCallback(callbackUrl, { campaignId, customerId, status: 'DELIVERED' });
        triggerEngagementStages();
      }
    }, deliverDelay);
  }, 50);

  function triggerEngagementStages() {
    // 3. Opened/Read (75% probability for WhatsApp/Email, 50% for SMS/RCS)
    const openProb = (channel === 'WhatsApp' || channel === 'Email') ? 0.75 : 0.50;
    const openDelay = 2000 + Math.random() * 3000; // 2-5s
    
    setTimeout(async () => {
      const isOpened = Math.random() < openProb;
      if (!isOpened) return;

      const openStatus = channel === 'WhatsApp' ? 'READ' : 'OPENED';
      addLog(campaignId, customerId, openStatus, `Opened by ${name}`);
      await sendCallback(callbackUrl, { campaignId, customerId, status: openStatus });

      // 4. Clicked (35% probability from opened)
      const clickDelay = 2000 + Math.random() * 4000; // 2-6s
      setTimeout(async () => {
        const isClicked = Math.random() < 0.35;
        if (!isClicked) return;

        addLog(campaignId, customerId, 'CLICKED', `Link clicked by ${name}`);
        await sendCallback(callbackUrl, { campaignId, customerId, status: 'CLICKED' });

        // 5. Converted (20% probability from clicked)
        const convertDelay = 3000 + Math.random() * 5000; // 3-8s
        setTimeout(async () => {
          const isConverted = Math.random() < 0.20;
          if (!isConverted) return;

          addLog(campaignId, customerId, 'CONVERTED', `Purchase completed by ${name}!`);
          await sendCallback(callbackUrl, { campaignId, customerId, status: 'CONVERTED' });
        }, convertDelay);

      }, clickDelay);

    }, openDelay);
  }
}

// Create HTTP Server
const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Healthcheck
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'OK', service: 'Channel Service Simulator' }));
    return;
  }

  // Get logs
  if (req.url === '/api/logs' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(logs));
    return;
  }

  // Dispatch campaign messages
  if (req.url === '/api/dispatch' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { campaignId, channel, messageTemplate, customers, callbackUrl } = payload;

        if (!campaignId || !channel || !customers || !callbackUrl) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing required parameters' }));
          return;
        }

        console.log(`[Simulator] Received dispatch for Campaign ${campaignId} (${channel}) to ${customers.length} customers`);

        // Start async life cycle simulation for each customer
        customers.forEach(customer => {
          simulateCustomerLifecycle(campaignId, customer, channel, callbackUrl);
        });

        res.writeHead(202, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: 'Simulation dispatch accepted',
          campaignId,
          batchSize: customers.length
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload: ' + err.message }));
      }
    });
    return;
  }

  // Fallback 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(PORT, () => {
  console.log(`📡 Separate Channel Service Simulator running on port ${PORT}`);
});
