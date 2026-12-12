import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:manasa@localhost:5432/soil_health_db',
});

export async function POST(request) {
  try {
    const body = await request.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
    const location = typeof body?.location === 'string' ? body.location.trim() : '';
    const farmType = typeof body?.farmType === 'string' ? body.farmType.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const confirmPassword =
      typeof body?.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: 'All required fields including confirm password must be filled.',
        },
        { status: 400 }
      );
    }

    // 1. Strict @gmail.com validation
    const gmailRegex = /^[a-z0-9._%+-]+@gmail\.com$/;
    if (!gmailRegex.test(email)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication Error: Please register using a valid @gmail.com address.',
        },
        { status: 400 }
      );
    }

    // 2. Optional 10-digit phone check
    if (phone !== '' && !/^\d{10}$/.test(phone)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation Error: Phone number must be exactly 10 digits.',
        },
        { status: 400 }
      );
    }

    // 3. Minimum 8-character password check
    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: 'Security Error: Password must be at least 8 characters long.',
        },
        { status: 400 }
      );
    }

    // 4. Password and confirmPassword match check
    if (password !== confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation Error: Password and Confirm Password do not match!',
        },
        { status: 400 }
      );
    }

    // 5. Check if email already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = $1',
      [email]
    );
    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { success: false, error: 'This Gmail address is already registered.' },
        { status: 400 }
      );
    }

    const cleanPhone = phone !== '' ? phone : null;
    const cleanLocation = location !== '' ? location : null;
    const cleanFarmType = farmType !== '' ? farmType : 'Staple Grains';

    const result = await pool.query(
      `INSERT INTO users (name, email, phone, location, farm_type, password)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, phone, location, farm_type, created_at`,
      [name, email, cleanPhone, cleanLocation, cleanFarmType, password]
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Account created and authenticated successfully!',
        user: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error.' },
      { status: 500 }
    );
  }
}