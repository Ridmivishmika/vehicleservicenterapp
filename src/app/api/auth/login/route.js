import { NextResponse } from 'next/server';
import { connectToDatabase, isDbConnected } from '@/lib/mongodb';
import User from '@/models/User';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyAdminPassword,
  verifyPasswordHash
} from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const identifier = String(body?.username || body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!process.env.AUTH_SECRET) {
      return NextResponse.json(
        { success: false, message: 'AUTH_SECRET is not configured on the server.' },
        { status: 500 }
      );
    }

    // 1. Check registered User accounts in MongoDB (by email)
    try {
      await connectToDatabase();
      if (isDbConnected() && identifier.includes('@')) {
        const user = await User.findOne({ email: identifier }).lean();
        if (user) {
          const valid = await verifyPasswordHash(password, user.passwordHash);
          if (!valid) {
            return NextResponse.json(
              { success: false, message: 'Invalid email or password.' },
              { status: 401 }
            );
          }
          const token = await signSessionToken(user.email, user.role || 'staff');
          const response = NextResponse.json({
            success: true,
            username: user.name,
            email: user.email,
            role: user.role || 'staff'
          });
          response.cookies.set(SESSION_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 60 * 24 * 7
          });
          return response;
        }
      }
    } catch {
      // Fall through to admin env check if DB lookup fails
    }

    // 2. Check environment-configured admin account
    const expectedUser = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
    const passCheck = await verifyAdminPassword(password);

    if (!expectedUser || !passCheck.configured) {
      return NextResponse.json(
        { success: false, message: 'Invalid email, username, or password.' },
        { status: 401 }
      );
    }

    if (identifier !== expectedUser || !passCheck.ok) {
      return NextResponse.json(
        { success: false, message: 'Invalid email, username, or password.' },
        { status: 401 }
      );
    }

    const token = await signSessionToken(expectedUser, 'admin');
    const response = NextResponse.json({ success: true, username: expectedUser, role: 'admin' });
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
      { success: false, message: err.message || 'Login failed' },
      { status: 500 }
    );
  }
}
