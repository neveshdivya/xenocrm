const { NextResponse } = require('next/server');
const CampaignRepository = require('../../../../lib/repositories/CampaignRepository');
const CampaignEventLogRepository = require('../../../../lib/repositories/CampaignEventLogRepository');
const SegmentService = require('../../../../lib/services/SegmentService');

async function POST(request) {
  try {
    const { campaignId, customerId, status, metadata } = await request.json();

    if (!campaignId || !customerId || !status) {
      return NextResponse.json({ error: 'Missing required webhook parameters' }, { status: 400 });
    }

    // 1. Log the event
    await CampaignEventLogRepository.create({
      campaignId,
      customerId,
      status,
      metadata: metadata ? String(metadata) : null,
      timestamp: new Date()
    });

    // 2. Map status to field name in Campaign schema
    let fieldToIncrement = null;
    switch (status) {
      case 'SENT':
        fieldToIncrement = 'sentCount';
        break;
      case 'DELIVERED':
        fieldToIncrement = 'deliveredCount';
        break;
      case 'FAILED':
        fieldToIncrement = 'failedCount';
        break;
      case 'OPENED':
        fieldToIncrement = 'openedCount';
        break;
      case 'READ':
        fieldToIncrement = 'readCount';
        break;
      case 'CLICKED':
        fieldToIncrement = 'clickedCount';
        break;
      case 'CONVERTED':
        fieldToIncrement = 'convertedCount';
        break;
    }

    if (fieldToIncrement) {
      await CampaignRepository.incrementStats(campaignId, fieldToIncrement, 1);
    }

    // 3. Check if all target recipients have been processed to complete the campaign
    // Trigger this check asynchronously to avoid blocking the webhook response
    setImmediate(async () => {
      try {
        const campaign = await CampaignRepository.findById(campaignId);
        if (campaign && campaign.status === 'PROCESSING') {
          let expectedCount = 0;
          if (campaign.segment) {
            expectedCount = await SegmentService.getAudienceSize(campaign.segment.rules);
          } else {
            // If no segment, assume all customers. We can query customer count
            const CustomerRepository = require('../../../../lib/repositories/CustomerRepository');
            const customers = await CustomerRepository.findAll();
            expectedCount = customers.length;
          }

          const processedCount = (campaign.deliveredCount || 0) + (campaign.failedCount || 0);
          
          if (processedCount >= expectedCount) {
            console.log(`[Webhook] Campaign ${campaignId} completely processed (${processedCount}/${expectedCount}). Updating status to COMPLETED.`);
            await CampaignRepository.update(campaignId, { status: 'COMPLETED' });
          }
        }
      } catch (err) {
        console.error(`[Webhook Async Status Update Error] Campaign: ${campaignId}`, err);
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Webhook channel POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { POST };
