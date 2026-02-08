import { handleMessage } from './message-router';
import { STORAGE_KEYS } from '../shared/constants';
import { setResume } from './state-manager';

chrome.runtime.onMessage.addListener(handleMessage);

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(STORAGE_KEYS.RESUME, (result) => {
    if (result[STORAGE_KEYS.RESUME]) {
      setResume(result[STORAGE_KEYS.RESUME]);
    }
  });
});
