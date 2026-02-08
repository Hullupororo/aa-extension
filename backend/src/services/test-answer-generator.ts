import type {
  GenerateTestAnswersRequest,
  GenerateTestAnswersResponse,
  TestAnswer,
} from '../types/index.js';
import { generateCompletion } from './claude-client.js';
import { buildTestAnswersSystemPrompt, buildTestAnswersUserPrompt } from '../prompts/test-answers.js';

export async function generateTestAnswers(
  request: GenerateTestAnswersRequest
): Promise<GenerateTestAnswersResponse> {
  const systemPrompt = buildTestAnswersSystemPrompt();
  const userPrompt = buildTestAnswersUserPrompt({
    resume: request.resume,
    vacancy: request.vacancy,
    questions: request.questions,
  });

  const response = await generateCompletion({
    systemPrompt,
    userPrompt,
    maxTokens: 2048,
  });

  return parseTestAnswersResponse({
    response,
    questionIds: request.questions.map((q) => q.id),
  });
}

function parseTestAnswersResponse(params: {
  response: string;
  questionIds: string[];
}): GenerateTestAnswersResponse {
  const { response, questionIds } = params;

  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Invalid response format from Claude');
  }

  let parsed: { answers: TestAnswer[]; coverLetter: string };
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('Failed to parse Claude response as JSON');
  }

  if (!Array.isArray(parsed.answers)) {
    throw new Error('Invalid answers format in Claude response');
  }

  const answersMap = new Map(parsed.answers.map((a) => [a.questionId, a.answer]));
  const answers: TestAnswer[] = questionIds.map((id) => ({
    questionId: id,
    answer: answersMap.get(id) ?? '',
  }));

  return {
    answers,
    coverLetter: parsed.coverLetter?.trim() ?? '',
  };
}
