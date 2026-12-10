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

export interface PrescriptionItem {
  molecule: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface OrdonnancePayload {
  session_id: string;
  working_diagnosis: string;
  prescriptions: PrescriptionItem[];
  lifestyle_advice: string;
  student_id: string;
}

export interface ScorecardRubric {
  category: string;
  criterion: string;
  score: number;
  maxScore: number;
  feedback: string;
}

export interface EcosScorecard {
  sessionId: string;
  patientName: string;
  studentId: string;
  historyTakingScore: number; // /20
  pharmacologicalScore: number; // /20
  totalScore: number; // /40
  percentage: number;
  rubrics: ScorecardRubric[];
  evaluatorNotes: string;
  status: 'EVALUATED' | 'PENDING_EVALUATION';
}

export interface WorkerNodeMetrics {
  id: string;
  url: string;
  provider: string;
  model: string;
  status: 'healthy' | 'standby' | 'offline' | 'down' | 'degraded';
  active_streams: number;
  total_requests_served: number;
  latency_ms: number;
}

export interface DispatcherMetrics {
  dispatcher_status: 'online' | 'degraded' | 'offline';
  algorithm: string;
  active_connections_total: number;
  workers: WorkerNodeMetrics[];
  failovers_triggered: number;
}

