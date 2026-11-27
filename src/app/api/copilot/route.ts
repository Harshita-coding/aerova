import { NextRequest, NextResponse } from 'next/server';
import { askGeminiCopilot } from '@/lib/gemini/client';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, airData, profile, history } = body;

    if (!query || typeof query !== 'string' || query.trim() === '') {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    if (!airData || !airData.current) {
      return NextResponse.json(
        { error: 'Air data context is required for grounded advice' },
        { status: 400 }
      );
    }

    const result = await askGeminiCopilot(query, airData, profile, history || []);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error in /api/copilot:', error);
    return NextResponse.json(
      { error: 'Internal server error processing AI query', details: error.message },
      { status: 500 }
    );
  }
}
