import { BACKEND_URL } from '../../../shared/constants';
import type { ParsedResume, VacancyInfo, TestQuestion, TestAnswer } from '../../../shared/types';

interface GenerateLetterResponse {
  letter: string;
}

interface GenerateTestAnswersResponse {
  answers: TestAnswer[];
  coverLetter: string;
}

export async function parseResume(file: File): Promise<ParsedResume> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${BACKEND_URL}/resume/parse`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to parse resume');
  }

  return response.json();
}

export async function generateCoverLetter(params: {
  resume: string;
  vacancy: VacancyInfo;
}): Promise<GenerateLetterResponse> {
  const response = await fetch(`${BACKEND_URL}/letter/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error('Failed to generate cover letter');
  }

  return response.json();
}

export async function generateTestAnswers(params: {
  resume: string;
  vacancy: VacancyInfo;
  questions: TestQuestion[];
}): Promise<GenerateTestAnswersResponse> {
  const response = await fetch(`${BACKEND_URL}/test/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error('Failed to generate test answers');
  }

  return response.json();
}
