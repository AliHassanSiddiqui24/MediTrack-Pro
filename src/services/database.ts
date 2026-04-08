import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('meditrack.db');

export const initDatabase = () => {
  try {
    // Users table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        profile_image TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Profiles table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER DEFAULT 1,
        name TEXT NOT NULL,
        age INTEGER,
        relation TEXT,
        photo TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Medications table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS medications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER,
        name TEXT NOT NULL,
        dosage TEXT,
        frequency TEXT,
        time_slots TEXT,
        start_date DATE,
        end_date DATE,
        doctor_name TEXT,
        pharmacy_name TEXT,
        pharmacy_phone TEXT,
        notes TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Medication history
    db.execSync(`
      CREATE TABLE IF NOT EXISTS medication_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        medication_id INTEGER,
        scheduled_time DATETIME,
        taken_time DATETIME,
        status TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Reminders
    db.execSync(`
      CREATE TABLE IF NOT EXISTS reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        medication_id INTEGER,
        notification_id TEXT,
        time TEXT,
        is_active INTEGER DEFAULT 1
      );
    `);

    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
  }
};

// Execute INSERT/UPDATE/DELETE queries
export const executeQuery = (query: string, params: any[] = []): any => {
  try {
    const result = db.runSync(query, params);
    return result;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
};

// Execute SELECT queries
export const executeSelect = (query: string, params: any[] = []): any => {
  try {
    const result = db.getAllSync(query, params);
    return { rows: { _array: result } };
  } catch (error) {
    console.error('Select error:', error);
    throw error;
  }
};

export default db;