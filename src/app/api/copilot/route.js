const { NextResponse } = require('next/server');
const AIService = require('../../../lib/services/AIService');
const { getCurrentUser } = require('../../../lib/auth');

async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const aiResult = await AIService.generateCampaignFromCopilot(prompt);
    
    return NextResponse.json(aiResult);
  } catch (err) {
    console.error("Copilot API POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { POST };
