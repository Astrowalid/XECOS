export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  email: string;
  student_id?: string;
  full_name: string;
  role: UserRole;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  email: string;
  password: string;
  full_name: string;
  student_id: string;
}

export interface Scenario {
  id: string;
  title: string;
  specialty: string;
  difficulty: string;
  duration_minutes: number;
  patient_name: string;
  patient_age: number;
  target_dialect: 'darija' | 'tashlhit' | 'french' | 'english';
  chief_complaint: string;
  door_briefing: string;
  vitals?: {
    bloodPressure: string;
    heartRate: number;
    temperature: number;
    oxygenSaturation: number;
    bloodSugar?: string;
    respiratoryRate?: number;
  };
}

export interface ActiveSessionItem {
  session_id: string;
  student_name: string;
  scenario: string;
  dialect: string;
  turns_count: number;
  status: string;
  last_active: string;
  handled_by: string;
}
