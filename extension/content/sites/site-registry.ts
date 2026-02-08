import type { SiteHandler } from './base-site';
import { HHSite } from './hh/hh-site';

const sites: SiteHandler[] = [new HHSite()];

export function detectSite(url: string): SiteHandler | null {
  return sites.find((site) => site.matchUrl(url)) ?? null;
}

export function getSiteHandler(): SiteHandler | null {
  return detectSite(window.location.href);
}
