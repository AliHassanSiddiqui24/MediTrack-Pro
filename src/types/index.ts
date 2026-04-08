export interface User {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  profile_image?: string;
  created_at: string;
}

export interface Profile {
  id: number;
  user_id: number;
  name: string;
  age?: number;
  relation?: string;
  photo?: string;
  created_at: string;
}

export interface Medication {
  id: number;
  profile_id: number;
  name: string;
  dosage: string;
  frequency: string;
  time_slots: string; // JSON string of times
  start_date: string;
  end_date?: string;
  doctor_name?: string;
  pharmacy_name?: string;
  pharmacy_phone?: string;
  notes?: string;
  is_active: number;
  created_at: string;
}

export interface MedicationLog {
  id: number;
  medication_id: number;
  scheduled_time: string;
  taken_time?: string;
  status: 'taken' | 'missed' | 'skipped' | 'pending';
  notes?: string;
  created_at: string;
}

export interface Reminder {
  id: number;
  medication_id: number;
  notification_id: string;
  time: string;
  is_active: number;
}