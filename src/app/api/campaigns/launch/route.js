const { NextResponse } = require('next/server');
const CampaignQueue = require('../../../../lib/queue/queue');
const { getCurrentUser } = require('../../../../lib/auth');

async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { campaignId } = await request.json();

    if (!campaignId) {
      return NextResponse.json({ error: 'Missing campaignId' }, { status: 400 });
    }

    // Trigger asynchronous queue job (either BullMQ or fallback)
    await CampaignQueue.addJob(campaignId);

    return NextResponse.json({
      success: true,
      message: 'Campaign launch scheduled in background queue'
    });
  } catch (err) {
    console.error("Campaign launch POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { POST };
