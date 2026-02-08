import { useState, useEffect, useCallback } from 'react';
import type { ParsedResume } from '../../../shared/types';
import { STORAGE_KEYS } from '../../../shared/constants';
import { parseResume } from '../api/backend-client';

interface UseResumeResult {
  resume: ParsedResume | null;
  isLoading: boolean;
  error: string | null;
  uploadResume: (file: File) => Promise<void>;
}

export function useResume(): UseResumeResult {
  const [resume, setResume] = useState<ParsedResume | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS.RESUME, (result) => {
      if (result[STORAGE_KEYS.RESUME]) {
        setResume(result[STORAGE_KEYS.RESUME]);
      }
    });
  }, []);

  const uploadResume = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);

    try {
      const parsed = await parseResume(file);
      await chrome.storage.local.set({ [STORAGE_KEYS.RESUME]: parsed });
      setResume(parsed);
      chrome.runtime.sendMessage({ type: 'SET_RESUME', payload: parsed });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { resume, isLoading, error, uploadResume };
}
