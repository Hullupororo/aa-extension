import type { GenerateLetterRequest, GenerateLetterResponse } from '../types/index.js';
import { generateCompletion } from './claude-client.js';
import { buildCoverLetterSystemPrompt, buildCoverLetterUserPrompt } from '../prompts/cover-letter.js';

export async function generateCoverLetter(
  request: GenerateLetterRequest
): Promise<GenerateLetterResponse> {
  const systemPrompt = buildCoverLetterSystemPrompt();
  const userPrompt = buildCoverLetterUserPrompt({
    resume: request.resume,
    vacancy: request.vacancy,
  });

  const letter = await generateCompletion({
    systemPrompt,
    userPrompt,
    maxTokens: 512,
  });

  return { letter: letter.trim() };
}
