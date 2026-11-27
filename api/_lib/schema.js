import getDb from './db.js';

let schemaPromise = null;

async function createTables() {
  const sql = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      specialization TEXT,
      license_number TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      date_of_birth TEXT,
      gender TEXT,
      contact_email TEXT,
      contact_phone TEXT,
      referral_source TEXT,
      presenting_concerns TEXT,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'discharged', 'on-hold')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('PHQ-9', 'GAD-7', 'PCL-5')),
      responses TEXT NOT NULL,
      total_score INTEGER,
      severity TEXT,
      severity_level INTEGER,
      cluster_scores TEXT,
      clusters_met TEXT,
      diagnosis TEXT,
      clinical_flags TEXT,
      recommendations TEXT,
      notes TEXT,
      administered_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      session_date TEXT DEFAULT CURRENT_DATE,
      session_number INTEGER,
      notes TEXT,
      mood_rating INTEGER CHECK (mood_rating >= 1 AND mood_rating <= 10),
      risk_level TEXT DEFAULT 'none' CHECK (risk_level IN ('none', 'low', 'moderate', 'high')),
      interventions_used TEXT,
      next_session_goals TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS clinical_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
      clinician_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      report_type TEXT NOT NULL,
      content TEXT NOT NULL,
      structured_data TEXT,
      source_file TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
}

export async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = createTables().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}
