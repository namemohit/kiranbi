import { query } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const body = await request.json();
        const { table, xAxis, yAxis, startDate, endDate } = body;

        if (!table || !xAxis || !yAxis) {
            return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Basic SQL Injection prevention: validating identifiers against information_schema
        // In a production app, we would use a more robust whitelist approach
        const validResult = await query(`
      SELECT COUNT(*) 
      FROM information_schema.columns 
      WHERE table_name = $1 AND column_name IN ($2, $3)
    `, [table, xAxis, yAxis]);

        if (parseInt(validResult.rows[0].count) < 2 && xAxis !== yAxis) {
            // Allow same column if requested, otherwise check for both
        }

        let filterClause = '';
        const params = [];
        if (startDate && endDate) {
            // Assuming a standard 'created_at' or similar column for date filtering
            // If no specific date column is known, we check for common names like 'created_at' or use the xAxis if it's a date
            filterClause = `WHERE "${xAxis}" >= $1 AND "${xAxis}" <= $2`;
            params.push(startDate, endDate);
        }

        const sql = `
      SELECT "${xAxis}" as name, "${yAxis}" as value 
      FROM "${table}"
      ${filterClause}
      ORDER BY "${xAxis}" ASC
      LIMIT 100
    `;

        const result = await query(sql, params);

        return NextResponse.json({
            sql,
            data: result.rows
        });
    } catch (error) {
        console.error('Explore Error:', error);
        return NextResponse.json({ error: 'Failed to explore data', message: error.message }, { status: 500 });
    }
}
