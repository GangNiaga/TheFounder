import { NextResponse } from 'next/server';
import { getDb } from '@/lib/data';
import { page, readListWindow } from '@/lib/api/window';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { rows, total } = page(getDb().departments.all(), readListWindow(request));
  return NextResponse.json({ departments: rows, total });
}
