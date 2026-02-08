export interface VacancyInfo {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements?: string;
  url: string;
}

export interface TestQuestion {
  id: string;
  type: 'text' | 'radio' | 'checkbox' | 'select';
  question: string;
  options?: string[];
  required: boolean;
}

export interface TestAnswer {
  questionId: string;
  answer: string | string[];
}

export type AutomationStatus = 'idle' | 'running' | 'paused' | 'error';

export interface AutomationState {
  status: AutomationStatus;
  currentVacancy: VacancyInfo | null;
  processedCount: number;
  appliedCount: number;
  skippedCount: number;
  errorMessage: string | null;
}

export type VacancyType = 'modal' | 'test-required' | 'external' | 'unknown';

export interface ApplyResult {
  success: boolean;
  error?: string;
  skipped?: boolean;
  reason?: string;
}

export interface ParsedResume {
  text: string;
  fileName: string;
}
