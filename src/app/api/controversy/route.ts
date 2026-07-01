import { NextResponse } from 'next/server';
import controversyData from '../../../../data/controversy-timeline.json';

export async function GET() {
  return NextResponse.json(controversyData);
}
