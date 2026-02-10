import { Pool } from 'pg';
import { NextResponse } from 'next/server';

export async function POST(request) {
    let connectionString;
    try {
        const body = await request.json();
        connectionString = body.connectionString;
    } catch (e) {
        return NextResponse.json({ success: false, error: 'Invalid Request', message: 'Request body must be valid JSON' }, { status: 400 });
    }

    if (!connectionString) {
        return NextResponse.json({ success: false, error: 'Input Missing', message: 'Connection string is required' }, { status: 400 });
    }

    const isSupabase = connectionString.includes('supabase.co');
    const isDefaultPort = connectionString.includes(':5432/');
    const maskedConn = connectionString.replace(/:\/\/.*@/, '://****:****@');

    console.log(`[API/Connect] Testing: ${maskedConn}`);

    const testPool = new Pool({
        connectionString,
        connectionTimeoutMillis: 30000, // Increase to 30s
        ssl: { rejectUnauthorized: false }
    });

    let client;
    try {
        client = await testPool.connect();
        const result = await client.query('SELECT NOW()');

        return NextResponse.json({
            success: true,
            message: 'Connection successful',
            timestamp: result.rows[0].now
        });
    } catch (err) {
        console.error('[API/Connect] Error:', err.message);

        let suggestion = 'Check your credentials and host.';
        if (isSupabase && isDefaultPort) {
            suggestion = 'Supabase detected on port 5432. Try port 6543 (Pooler) if you are on a restricted network.';
        } else if (err.message.includes('timeout')) {
            suggestion = 'The database didn\'t respond in time. Check if the database host is accessible from your current network.';
        }

        return NextResponse.json({
            success: false,
            error: 'Connection failed',
            message: err.message,
            suggestion: suggestion
        }, { status: 200 });
    } finally {
        if (client) client.release();
        await testPool.end();
    }
}
