const { NextResponse } = require('next/server');
const SegmentService = require('../../../../lib/services/SegmentService');
const { getCurrentUser } = require('../../../../lib/auth');

async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { rules } = await request.json();
    
    if (!rules) {
      return NextResponse.json({ error: 'Rules object is required' }, { status: 400 });
    }

    const matching = await SegmentService.getMatchingCustomers(rules);
    const size = matching.length;
    const preview = matching.slice(0, 10).map(c => ({
      id: c.id,
      name: c.name,
      email: c.email,
      city: c.city,
      lifetimeValue: c.lifetimeValue,
      orderCount: c.orderCount,
      preferences: c.preferences,
      lastPurchaseDate: c.lastPurchaseDate
    }));
    
    return NextResponse.json({ size, preview });
  } catch (err) {
    console.error("Segment size POST error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { POST };
