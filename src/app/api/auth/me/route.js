const { NextResponse } = require('next/server');
const { getCurrentUser } = require('../../../../lib/auth');

async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error("Auth me check error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// Post action acts as a logout
async function POST(request) {
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.delete('token');
  return response;
}

module.exports = { GET, POST };
