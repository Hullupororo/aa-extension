import pdfParse from 'pdf-parse';
import type { ParsedResume } from '../types/index.js';

export async function parseResumeFromBuffer(params: {
  buffer: Buffer;
  fileName: string;
}): Promise<ParsedResume> {
  const { buffer, fileName } = params;
  const result = await pdfParse(buffer);

  return {
    text: cleanResumeText(result.text),
    fileName,
  };
}

function cleanResumeText(text: string): string {
  return text
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[^\S\n]+/g, ' ')
    .trim();
}
