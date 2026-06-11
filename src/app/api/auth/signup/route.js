const { NextResponse } = require('next/server');
const bcrypt = require('bcryptjs');
const UserRepository = require('../../../../lib/repositories/UserRepository');
const { signToken } = require('../../../../lib/auth');

async function POST(request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Missing name, email, or password' }, { status: 400 });
    }

    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserRepository.create({
      name,
      email,
      password: hashedPassword,
      role: 'marketer'
    });

    const token = signToken({ id: user.id, email: user.email, name: user.name });

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });

    // Set HTTPOnly cookie for session management
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/'
    });

    return response;
  } catch (err) {
    console.error("Signup API error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { POST };
