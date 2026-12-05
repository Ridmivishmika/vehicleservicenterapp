import { NextResponse } from 'next/server';
import { getDbStatus, connectToDatabase } from '@/lib/mongodb';

export async function GET() {
  try {
    await connectToDatabase();
    const status = getDbStatus();
    return NextResponse.json({ success: true, ...status });
  } catch (err) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: 'Runtime database URI changes are disabled for security. Configure MONGODB_URI in environment variables.'
    },
    { status: 403 }
  );
}
