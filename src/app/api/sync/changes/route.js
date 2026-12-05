import { NextResponse } from 'next/server';
import { getIncrementalChanges, applyClientSyncBatch } from '@/lib/dataStore';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const since = searchParams.get('since') || '';
    const result = await getIncrementalChanges(since);
    return NextResponse.json(result, { status: result.connected ? 200 : 503 });
  } catch (err) {
    return NextResponse.json(
      { success: false, connected: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const ops = Array.isArray(body?.ops) ? body.ops : [];
    const result = await applyClientSyncBatch(ops);
    return NextResponse.json(result, { status: result.connected ? 200 : 503 });
  } catch (err) {
    return NextResponse.json(
      { success: false, connected: false, error: err.message },
      { status: 500 }
    );
  }
}
