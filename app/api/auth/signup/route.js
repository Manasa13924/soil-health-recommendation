import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:manasa@localhost:5432/soil_health_db',
});

export async function POST(request) {
  try {
    const { name, email, phone, location, farmType, password, confirmPassword } = await request.json();

    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json({ success: false, error: 'All required fields including confirm password must be filled.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Strict Gmail Authentication check
    if (!cleanEmail.endsWith('@gmail.com') || cleanEmail.length <= 10) {
      return NextResponse.json(
        { success: false, error: 'Authentication Error: Please register using a valid @gmail.com address.' },
        { status: 400 }
      );
    }

    // 2. Strict 10-digit phone validation check
    const cleanPhone = phone ? phone.trim() : '';
    if (cleanPhone !== '') {
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(cleanPhone)) {
        return NextResponse.json(
          { success: false, error: 'Validation Error: Phone number must be exactly 10 digits.' },
          { status: 400 }
        );
      }
    }

    // 3. Minimum 8-character password check
    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Security Error: Password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    // 4. Strict Password Matching check
    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Validation Error: Password and Confirm Password do not match!' },
        { status: 400 }
      );
    }

    // Check if email is already registered
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
    if (existingUser.rows.length > 0) {
      return NextResponse.json({ success: false, error: 'This Gmail address is already registered.' }, { status: 400 });
    }

    const cleanLocation = location && location.trim() !== '' ? location.trim() : null;
    const cleanFarmType = farmType && farmType.trim() !== '' ? farmType.trim() : 'Staple Grains';

    // Insert user into PostgreSQL with all profile parameters
    const result = await pool.query(
      `INSERT INTO users (name, email, phone, location, farm_type, password) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, name, email, phone, location, farm_type, created_at`,
      [name.trim(), cleanEmail, cleanPhone !== '' ? cleanPhone : null, cleanLocation, cleanFarmType, password]
    );

    return NextResponse.json({
      success: true,
      message: 'Account created and authenticated successfully!',
      user: result.rows[0],
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}