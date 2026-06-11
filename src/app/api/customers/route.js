const { NextResponse } = require('next/server');
const CustomerRepository = require('../../../lib/repositories/CustomerRepository');
const { getCurrentUser } = require('../../../lib/auth');

async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const limit = parseInt(searchParams.get('limit') || '50');

    let customers = await CustomerRepository.findAll();

    if (search) {
      const q = search.toLowerCase();
      customers = customers.filter(c => 
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
      );
    }

    // Sort by last purchase date descending
    customers.sort((a, b) => {
      if (!a.lastPurchaseDate) return 1;
      if (!b.lastPurchaseDate) return -1;
      return new Date(b.lastPurchaseDate) - new Date(a.lastPurchaseDate);
    });

    return NextResponse.json({
      customers: customers.slice(0, limit),
      totalCount: customers.length
    });
  } catch (err) {
    console.error("Customers GET error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { GET };
