const { NextResponse } = require('next/server');
const CustomerRepository = require('../../../../lib/repositories/CustomerRepository');
const { getCurrentUser } = require('../../../../lib/auth');

async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const customer = await CustomerRepository.findById(id);
    
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Sort customer orders by date descending
    if (customer.orders) {
      customer.orders.sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
    }

    return NextResponse.json({ customer });
  } catch (err) {
    console.error("Customer detail GET error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { GET };
