import type { Request, Response } from 'express';
import { parseResumeFromBuffer } from '../services/pdf-parser.js';

export async function handleResumeUpload(req: Request, res: Response): Promise<void> {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const result = await parseResumeFromBuffer({
      buffer: file.buffer,
      fileName: file.originalname,
    });

    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse resume';
    res.status(500).json({ error: message });
  }
}
