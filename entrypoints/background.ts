import { defineBackground } from 'wxt/utils/define-background';
import type { Project } from '@/types/env';
import { getProjects, onProjectsChanged, seedDefaultProjectsIfEmpty } from '@/utils/storage';
import { findActiveMatch } from '@/utils/url';
import { getBadgeCode, getColorHex } from '@/utils/badge';

export default defineBackground(() => {
  let projectsCache: Project[] = [];

  async function refreshProjectsCache(): Promise<void> {
    projectsCache = await getProjects();
  }

  async function updateBadgeForTab(tabId: number, url: string | undefined): Promise<void> {
    const match = findActiveMatch(url, projectsCache);

    if (!match) {
      await chrome.action.setBadgeText({ tabId, text: '' });
      await chrome.action.setTitle({ tabId, title: 'EnvSwitch' });
      return;
    }

    const { project, environment } = match;
    await chrome.action.setBadgeText({ tabId, text: getBadgeCode(environment.label) });
    await chrome.action.setBadgeBackgroundColor({
      tabId,
      color: getColorHex(environment.color),
    });
    await chrome.action.setTitle({
      tabId,
      title: `EnvSwitch — ${project.name} / ${environment.label}`,
    });
  }

  async function refreshActiveTabBadge(): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id != null) {
      await updateBadgeForTab(tab.id, tab.url);
    }
  }

  chrome.runtime.onInstalled.addListener(() => {
    seedDefaultProjectsIfEmpty()
      .then(refreshProjectsCache)
      .then(refreshActiveTabBadge);
  });

  chrome.runtime.onStartup.addListener(() => {
    refreshProjectsCache().then(refreshActiveTabBadge);
  });

  onProjectsChanged((projects) => {
    projectsCache = projects;
    refreshActiveTabBadge();
  });

  chrome.tabs.onActivated.addListener(({ tabId }) => {
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError || !tab) return;
      updateBadgeForTab(tabId, tab.url);
    });
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' || changeInfo.url) {
      updateBadgeForTab(tabId, tab.url);
    }
  });

  refreshProjectsCache().then(refreshActiveTabBadge);
});
