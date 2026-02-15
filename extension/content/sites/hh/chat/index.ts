/**
 * Entry point for chat iframe content script
 * Runs inside chatik.hh.ru iframe
 */

import './robot-recruiter';

console.log('[ChatScript] Loaded in chatik iframe:', window.location.href);
