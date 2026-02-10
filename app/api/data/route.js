import { query } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
    console.log('[API/Data] Fetching dashboard data...');
    try {
        console.log('[API/Data] Querying information_schema for tables...');
        const tablesResult = await query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);

        const tables = tablesResult.rows.map(r => r.table_name);
        console.log(`[API/Data] Found ${tables.length} tables:`, tables);

        const data = {
            connected: true,
            tables: tables,
            stats: {
                totalRecords: 0,
                lastUpdated: new Date().toISOString()
            },
            charts: {
                revenue: [
                    { name: 'Jan', value: 4000 },
                    { name: 'Feb', value: 3000 },
                    { name: 'Mar', value: 5000 },
                    { name: 'Apr', value: 2780 },
                    { name: 'May', value: 1890 },
                    { name: 'Jun', value: 2390 },
                ]
            }
        };

        return NextResponse.json(data);
    } catch (error) {
        console.error('[API/Data] Database Error:', error);
        return NextResponse.json({
            error: 'Failed to fetch data',
            message: error.message,
            trace: 'Error occurred during table discovery query'
        }, { status: 500 });
    }
}
