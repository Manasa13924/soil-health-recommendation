import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function POST(req) {
  try {
    const { credential } = await req.json();
    if (!credential) {
      return NextResponse.json({ error: 'Missing Google credential token.' }, { status: 400 });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return NextResponse.json({ error: 'Invalid Google token.' }, { status: 401 });
    }

    const payload = await verifyRes.json();
    const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (expectedClientId && payload.aud !== expectedClientId) {
      return NextResponse.json({ error: 'Token audience mismatch.' }, { status: 401 });
    }

    const email = String(payload.email || '').trim().toLowerCase();
    if (!email || payload.email_verified === 'false') {
      return NextResponse.json({ error: 'Google email is not verified.' }, { status: 400 });
    }

    const name = String(payload.name || email.split('@')[0] || 'Farmer').trim();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        location TEXT,
        farm_type TEXT DEFAULT 'Staple Grains',
        password_hash TEXT,
        auth_provider TEXT DEFAULT 'local',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const existing = await pool.query(
      'SELECT id, name, email, phone, location, farm_type FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    let user;
    if (existing.rows.length > 0) {
      user = existing.rows[0];
    } else {
      const inserted = await pool.query(
        `INSERT INTO users (name, email, farm_type, auth_provider)
         VALUES ($1, $2, 'Staple Grains', 'google')
         RETURNING id, name, email, phone, location, farm_type`,
        [name, email]
      );
      user = inserted.rows[0];
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    console.error('Google auth error:', err);
    return NextResponse.json({ error: 'Google authentication failed.' }, { status: 500 });
  }
}