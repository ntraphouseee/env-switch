import type { ActiveMatch, Environment, Project } from '@/types/env';

export function safeParseUrl(url: string | undefined | null): URL | null {
  if (!url) return null;
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function getOrigin(url: string | undefined | null): string | null {
  const parsed = safeParseUrl(url);
  return parsed ? parsed.origin : null;
}

export function findActiveMatch(
  url: string | undefined | null,
  projects: Project[]
): ActiveMatch | null {
  const origin = getOrigin(url);
  if (!origin) return null;

  for (const project of projects) {
    for (const environment of project.environments) {
      if (getOrigin(environment.baseUrl) === origin) {
        return { project, environment };
      }
    }
  }
  return null;
}

/**
 * Builds the URL to navigate to when switching environments, preserving the
 * current pathname, search params, and hash on top of the target environment's
 * origin (and base path, if any).
 */
export function buildTargetUrl(currentUrl: string, targetEnv: Environment): string | null {
  const current = safeParseUrl(currentUrl);
  const target = safeParseUrl(targetEnv.baseUrl);
  if (!current || !target) return null;

  const basePath = target.pathname === '/' ? '' : target.pathname;
  const combinedPath = `${basePath}${current.pathname}`.replace(/\/{2,}/g, '/');

  const result = new URL(target.origin);
  result.pathname = combinedPath || '/';
  result.search = current.search;
  result.hash = current.hash;

  return result.toString();
}

export async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ?? null;
}

export async function openUrlInTab(
  url: string,
  options: { tabId?: number; newTab?: boolean } = {}
): Promise<void> {
  const { tabId, newTab } = options;
  if (newTab || tabId == null) {
    await chrome.tabs.create({ url });
    return;
  }
  await chrome.tabs.update(tabId, { url });
}
