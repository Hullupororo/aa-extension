import { getSiteHandler } from './sites/site-registry';
import { initAutomation } from './core/automation-controller';

function initialize(): void {
  const siteHandler = getSiteHandler();

  if (!siteHandler) {
    return;
  }

  initAutomation({
    extractVacancies: () => siteHandler.extractVacancies(),
    applyToVacancy: (vacancy, resume) => siteHandler.applyToVacancy(vacancy, resume),
    goToNextPage: () => siteHandler.goToNextPage(),
  });
}

initialize();
