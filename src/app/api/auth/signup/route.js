import { NextResponse } from 'next/server';
import { connectToDatabase, isDbConnected } from '@/lib/mongodb';
import User from '@/models/User';
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Please enter your full name.' },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 4) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 4 characters.' },
        { status: 400 }
      );
    }

    if (!process.env.AUTH_SECRET) {
      return NextResponse.json(
        { success: false, message: 'AUTH_SECRET is not configured on the server.' },
        { status: 500 }
      );
    }

    await connectToDatabase();
    if (!isDbConnected()) {
      return NextResponse.json(
        { success: false, message: 'Database is offline. Connect to MongoDB to create a new account.' },
        { status: 503 }
      );
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'staff'
    });

    const token = await signSessionToken(user.email, user.role);
    const response = NextResponse.json(
      {
        success: true,
        user: { name: user.name, email: user.email, role: user.role }
      },
      { status: 201 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err.message || 'Sign up failed' },
      { status: 500 }
    );
  }
}
