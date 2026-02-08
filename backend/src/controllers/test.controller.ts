import type { Request, Response } from 'express';
import type { GenerateTestAnswersRequest } from '../types/index.js';
import { generateTestAnswers } from '../services/test-answer-generator.js';

export async function handleGenerateTestAnswers(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as GenerateTestAnswersRequest;

    if (!body.resume || !body.vacancy || !body.questions?.length) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const result = await generateTestAnswers(body);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate answers';
    res.status(500).json({ error: message });
  }
}
