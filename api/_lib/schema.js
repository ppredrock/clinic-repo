import getDb from './db.js';

export async function ensureSchema() {
  const sql = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      specialization VARCHAR(255),
      license_number VARCHAR(255),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS patients (
      id SERIAL PRIMARY KEY,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      first_name VARCHAR(255) NOT NULL,
      last_name VARCHAR(255) NOT NULL,
      date_of_birth DATE,
      gender VARCHAR(50),
      contact_email VARCHAR(255),
      contact_phone VARCHAR(50),
      referral_source VARCHAR(255),
      presenting_concerns TEXT[],
      status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'discharged', 'on-hold')),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS assessments (
      id SERIAL PRIMARY KEY,
      patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(10) NOT NULL CHECK (type IN ('PHQ-9', 'GAD-7', 'PCL-5')),
      responses JSONB NOT NULL,
      total_score INTEGER,
      severity VARCHAR(50),
      severity_level INTEGER,
      cluster_scores JSONB,
      clusters_met JSONB,
      diagnosis TEXT,
      clinical_flags JSONB,
      recommendations JSONB,
      notes TEXT,
      administered_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      session_date DATE DEFAULT CURRENT_DATE,
      session_number INTEGER,
      notes TEXT,
      mood_rating INTEGER CHECK (mood_rating >= 1 AND mood_rating <= 10),
      risk_level VARCHAR(20) DEFAULT 'none' CHECK (risk_level IN ('none', 'low', 'moderate', 'high')),
      interventions_used TEXT[],
      next_session_goals TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
}
