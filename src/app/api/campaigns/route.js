const { NextResponse } = require('next/server');
const CampaignRepository = require('../../../lib/repositories/CampaignRepository');
const { getCurrentUser } = require('../../../lib/auth');

async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const campaigns = await CampaignRepository.findAll();
    return NextResponse.json({ campaigns });
  } catch (err) {
    console.error("Campaigns GET error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description, channel, messageTemplate, segmentId } = await request.json();

    if (!name || !channel || !messageTemplate) {
      return NextResponse.json({ error: 'Missing required parameters: name, channel, or messageTemplate' }, { status: 400 });
    }

    const campaign = await CampaignRepository.create({
      name,
      description,
      channel,
      messageTemplate,
      segmentId,
      status: 'DRAFT'
    });

    return NextResponse.json({
      success: true,
      campaign
    });
  } catch (err) {
    console.error("Campaigns POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { GET, POST };
