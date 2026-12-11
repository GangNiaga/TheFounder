import { NextResponse } from 'next/server';
import { getDb } from '@/lib/data';
import { groupRoadmapByQuarter } from '@/lib/roadmap';
import { page, readListWindow } from '@/lib/api/window';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { rows, total } = page(getDb().roadmap.all(), readListWindow(request));
  return NextResponse.json({ quarters: groupRoadmapByQuarter(rows), total });
}
