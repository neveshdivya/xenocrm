const CampaignRepository = require('../repositories/CampaignRepository');
const SegmentService = require('../services/SegmentService');
const CustomerRepository = require('../repositories/CustomerRepository');

let useBullMQ = false;
let bullQueue = null;

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const CHANNEL_SERVICE_URL = process.env.CHANNEL_SERVICE_URL || 'http://localhost:3001';
const NEXT_APP_URL = process.env.NEXT_APP_URL || 'http://localhost:3000';

// Check if we can initialize BullMQ
try {
  if (process.env.REDIS_URL) {
    const { Queue, Worker } = require('bullmq');
    const IORedis = require('ioredis');
    
    const connection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false
    });

    connection.on('error', (err) => {
      console.warn("⚠️ Redis connection failed. Campaign Queue falling back to In-Memory mode.", err.message);
      useBullMQ = false;
    });

    bullQueue = new Queue('campaign-dispatch', { connection });
    
    // Set up the BullMQ Worker
    new Worker('campaign-dispatch', async (job) => {
      await processCampaignDispatch(job.data.campaignId);
    }, { connection });

    useBullMQ = true;
    console.log("🚀 BullMQ initialized successfully with Redis.");
  } else {
    console.log("ℹ️ REDIS_URL not set. Campaign Queue running in local In-Memory mode.");
    useBullMQ = false;
  }
} catch (err) {
  console.warn("⚠️ Failed to load BullMQ/Redis. Running in local In-Memory mode.", err.message);
  useBullMQ = false;
}

// Background processor that sends the campaign dispatch to the Channel Service
async function processCampaignDispatch(campaignId) {
  try {
    console.log(`[Queue] Starting dispatch processing for Campaign ID: ${campaignId}`);
    
    const campaign = await CampaignRepository.findById(campaignId);
    if (!campaign) {
      console.error(`[Queue Error] Campaign not found: ${campaignId}`);
      return;
    }

    // Update status to PROCESSING
    await CampaignRepository.update(campaignId, { status: 'PROCESSING' });

    // Fetch matching customers
    let targetCustomers = [];
    if (campaign.segment) {
      targetCustomers = await SegmentService.getMatchingCustomers(campaign.segment.rules);
      console.log(`[Queue] Segment '${campaign.segment.name}' matched ${targetCustomers.length} customers.`);
    } else {
      // Fallback to all customers if no segment is specified
      targetCustomers = await CustomerRepository.findAll();
      console.log(`[Queue] No segment associated. Targeting all ${targetCustomers.length} customers.`);
    }

    if (targetCustomers.length === 0) {
      console.log(`[Queue] Zero matching customers for campaign: ${campaign.name}. Completing immediately.`);
      await CampaignRepository.update(campaignId, { status: 'COMPLETED' });
      return;
    }

    // Prepare dispatch package
    const dispatchPayload = {
      campaignId: campaign.id,
      channel: campaign.channel,
      messageTemplate: campaign.messageTemplate,
      customers: targetCustomers.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone
      })),
      callbackUrl: `${NEXT_APP_URL}/api/webhook/channel`
    };

    console.log(`[Queue] Sending dispatch request to Channel Service simulator at: ${CHANNEL_SERVICE_URL}/api/dispatch`);
    
    const res = await fetch(`${CHANNEL_SERVICE_URL}/api/dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dispatchPayload)
    });

    if (res.ok) {
      console.log(`[Queue] Dispatch request accepted by Channel Service for Campaign: ${campaign.name}`);
    } else {
      const errorText = await res.text();
      throw new Error(`Channel service rejected dispatch: ${errorText}`);
    }
  } catch (err) {
    console.error(`[Queue Error] Failed to process campaign dispatch ${campaignId}:`, err.message);
    await CampaignRepository.update(campaignId, { status: 'FAILED' });
  }
}

// Unified queue object
const CampaignQueue = {
  async addJob(campaignId) {
    if (useBullMQ && bullQueue) {
      try {
        await bullQueue.add('dispatch', { campaignId }, { removeOnComplete: true });
        console.log(`[Queue] Job queued in Redis for campaign: ${campaignId}`);
        return;
      } catch (err) {
        console.warn("⚠️ BullMQ queuing failed. Falling back to in-memory dispatch execution.", err.message);
      }
    }

    // In-Memory Fallback: execute asynchronously using setImmediate/setTimeout to prevent blocking the HTTP response thread
    console.log(`[Queue] In-Memory Queue: Scheduling dispatch processing for campaign: ${campaignId}`);
    setImmediate(async () => {
      await processCampaignDispatch(campaignId);
    });
  }
};

module.exports = CampaignQueue;
