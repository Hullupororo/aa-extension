import type { Request, Response } from 'express';
import type { GenerateLetterRequest } from '../types/index.js';
import { generateCoverLetter } from '../services/letter-generator.js';

export async function handleGenerateLetter(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as GenerateLetterRequest;

    if (!body.resume || !body.vacancy) {
      res.status(400).json({ error: 'Missing resume or vacancy data' });
      return;
    }

    const result = await generateCoverLetter(body);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate letter';
    res.status(500).json({ error: message });
  }
}
