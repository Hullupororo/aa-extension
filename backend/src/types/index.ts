export interface ParsedResume {
  text: string;
  fileName: string;
}

export interface VacancyInfo {
  title: string;
  company: string;
  description: string;
  requirements?: string;
}

export interface GenerateLetterRequest {
  resume: string;
  vacancy: VacancyInfo;
}

export interface GenerateLetterResponse {
  letter: string;
}

export interface TestQuestion {
  id: string;
  type: 'text' | 'radio' | 'checkbox' | 'select';
  question: string;
  options?: string[];
  required: boolean;
}

export interface GenerateTestAnswersRequest {
  resume: string;
  vacancy: VacancyInfo;
  questions: TestQuestion[];
}

export interface TestAnswer {
  questionId: string;
  answer: string | string[];
}

export interface GenerateTestAnswersResponse {
  answers: TestAnswer[];
  coverLetter: string;
}

export interface ApiError {
  error: string;
  details?: string;
}
