const { NextResponse } = require('next/server');
const SegmentRepository = require('../../../lib/repositories/SegmentRepository');
const SegmentService = require('../../../lib/services/SegmentService');
const { getCurrentUser } = require('../../../lib/auth');

async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const segments = await SegmentRepository.findAll();
    
    // Add size parameter dynamically to each segment
    const segmentsWithSizes = await Promise.all(segments.map(async (seg) => {
      const size = await SegmentService.getAudienceSize(seg.rules);
      return { ...seg, size };
    }));

    return NextResponse.json({ segments: segmentsWithSizes });
  } catch (err) {
    console.error("Segments GET error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, rules, description, queryText } = await request.json();

    if (!name || !rules) {
      return NextResponse.json({ error: 'Missing name or rules configuration' }, { status: 400 });
    }

    const segment = await SegmentService.saveSegment({ name, rules, description, queryText });
    const size = await SegmentService.getAudienceSize(rules);

    return NextResponse.json({
      success: true,
      segment: { ...segment, size }
    });
  } catch (err) {
    console.error("Segments POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { GET, POST };
