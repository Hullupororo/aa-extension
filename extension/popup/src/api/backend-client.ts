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
  // Use background script to bypass CORS/Private Network Access restrictions
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'GENERATE_LETTER', payload: { vacancy: params.vacancy } },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response?.error) {
          reject(new Error(response.error));
          return;
        }
        resolve(response);
      }
    );
  });
}

export async function generateTestAnswers(params: {
  resume: string;
  vacancy: VacancyInfo;
  questions: TestQuestion[];
}): Promise<GenerateTestAnswersResponse> {
  // Use background script to bypass CORS/Private Network Access restrictions
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'GENERATE_TEST_ANSWERS', payload: { vacancy: params.vacancy, questions: params.questions } },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response?.error) {
          reject(new Error(response.error));
          return;
        }
        resolve(response);
      }
    );
  });
}

export async function generateChatAnswer(params: {
  question: string;
  context?: string;
}): Promise<{ answer: string }> {
  // Use background script to bypass CORS/Private Network Access restrictions
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'GENERATE_CHAT_ANSWER', payload: params },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response?.error) {
          reject(new Error(response.error));
          return;
        }
        resolve(response);
      }
    );
  });
}
