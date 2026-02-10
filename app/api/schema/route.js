import { query } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('table');

    if (!table) {
        return NextResponse.json({ error: 'Table name is required' }, { status: 400 });
    }

    try {
        const columnsResult = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = $1 AND table_schema = 'public'
    `, [table]);

        return NextResponse.json({
            table,
            columns: columnsResult.rows
        });
    } catch (error) {
        console.error('Schema Fetch Error:', error);
        return NextResponse.json({ error: 'Failed to fetch schema' }, { status: 500 });
    }
}
