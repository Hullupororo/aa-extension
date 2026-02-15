import { getSiteHandler } from './sites/site-registry';
import { initAutomation, continueAutomationOnResponsePage, checkAndContinueAutomation } from './core/automation-controller';

async function initialize(): Promise<void> {
  console.log('[Content] Starting initialization...');

  const siteHandler = getSiteHandler();

  if (!siteHandler) {
    console.log('[Content] No site handler found, exiting');
    return;
  }

  console.log('[Content] Initializing on:', window.location.pathname);

  // Check if we should redirect to search page (after form submission)
  const pendingRedirect = await checkPendingRedirect();
  if (pendingRedirect) {
    console.log('[Content] Will redirect, stopping initialization');
    return; // Will redirect, don't continue initialization
  }

  // Save search page URL for returning after response
  if (window.location.pathname.includes('/search/vacancy')) {
    chrome.storage.local.set({ hh_search_url: window.location.href });
    console.log('[Content] Saved search URL:', window.location.href);
  }

  // Check if we're on a response page and should continue automation
  if (window.location.pathname.includes('/applicant/vacancy_response')) {
    console.log('[Content] On response page, checking for pending automation...');
    continueAutomationOnResponsePage(siteHandler);
    return;
  }

  // Initialize automation (works on any page, not just search)
  console.log('[Content] Initializing automation handler...');
  initAutomation({
    extractVacancies: () => siteHandler.extractVacancies(),
    applyToVacancy: (vacancy, resume) => siteHandler.applyToVacancy(vacancy, resume),
    goToNextPage: () => siteHandler.goToNextPage(),
  });
  console.log('[Content] Automation handler initialized');

  // Check if automation was running and should continue
  console.log('[Content] Checking if automation should auto-continue...');
  await checkAndContinueAutomation();
  console.log('[Content] Initialization complete');
}

async function checkPendingRedirect(): Promise<boolean> {
  try {
    const result = await chrome.storage.local.get(['pending_redirect_to_search', 'hh_search_url']);
    console.log('[Content] Checked pending redirect:', result.pending_redirect_to_search ? 'YES' : 'no');

    if (result.pending_redirect_to_search) {
      console.log('[Content] Pending redirect detected, redirecting to search page...');
      // Clear the flag
      await chrome.storage.local.remove('pending_redirect_to_search');

      // Redirect to search page
      const searchUrl = result.hh_search_url || 'https://hh.ru/search/vacancy';
      console.log('[Content] Redirecting to:', searchUrl);
      window.location.href = searchUrl;
      return true;
    }

    return false;
  } catch (err) {
    console.error('[Content] Error checking pending redirect:', err);
    return false;
  }
}

initialize();
