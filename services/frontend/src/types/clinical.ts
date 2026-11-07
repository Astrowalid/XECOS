export type Dialect = 'darija' | 'tashlhit' | 'french' | 'english';

export type StationView = 'door' | 'room';

export type AppTheme = 'light' | 'dark';

export interface Vitals {
  bloodPressure: string;
  heartRate: number;
  temperature: number;
  oxygenSaturation: number;
  bloodSugar?: string;
  respiratoryRate?: number;
}

export interface PatientProfile {
  sessionId: string;
  patientName: string;
  patientAge: number;
  chiefComplaint: string;
  hiddenPathology?: string;
  dialect: Dialect;
  vitals: Vitals;
}

export interface ChatMessage {
  id: string;
  role: 'doctor' | 'patient';
  content: string;
  timestamp: string;
  streaming?: boolean;
}

export interface StreamChunk {
  token: string;
  done: boolean;
}

export interface ConsultationSession {
  id: string;
  title: string;
  patient: PatientProfile;
  messages: ChatMessage[];
  createdAt: string;
}

export interface ClinicalScratchpad {
  freeNotes: string;
  hypotheses: string;
  keyPoints: string;
  lastSaved?: string;
}
