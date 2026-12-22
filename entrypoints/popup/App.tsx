import { useEffect, useMemo, useState } from 'react';
import {
  Settings,
  ExternalLink,
  Loader2,
  CircleCheck,
  CircleAlert,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import type { Environment, Project } from '@/types/env';
import { getProjects, onProjectsChanged } from '@/utils/storage';
import { buildTargetUrl, findActiveMatch, getActiveTab, getOrigin, openUrlInTab } from '@/utils/url';
import { ColorDot } from '@/components/ColorDot';

type ClearStatus = 'idle' | 'pending' | 'done' | 'error';

function shortenUrl(url: string, max = 42): string {
  if (url.length <= max) return url;
  return `${url.slice(0, max - 1)}…`;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeTab, setActiveTab] = useState<chrome.tabs.Tab | null>(null);
  const [clearStatus, setClearStatus] = useState<ClearStatus>('idle');

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      const [tab, projectList] = await Promise.all([getActiveTab(), getProjects()]);
      if (cancelled) return;
      setActiveTab(tab);
      setProjects(projectList);
      setLoading(false);
    }

    loadAll();
    const unsubscribe = onProjectsChanged((next) => setProjects(next));

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const match = useMemo(() => findActiveMatch(activeTab?.url, projects), [activeTab, projects]);
  const currentOrigin = useMemo(() => getOrigin(activeTab?.url), [activeTab]);

  const siblings = useMemo(() => {
    if (!match) return [];
    return match.project.environments.filter((e) => e.id !== match.environment.id);
  }, [match]);

  async function switchToSibling(environment: Environment, newTab: boolean) {
    if (!activeTab?.url) return;
    const target = buildTargetUrl(activeTab.url, environment);
    if (!target) return;
    await openUrlInTab(target, { tabId: activeTab.id, newTab });
    window.close();
  }

  async function jumpToEnvironment(environment: Environment, newTab: boolean) {
    await openUrlInTab(environment.baseUrl, { tabId: activeTab?.id, newTab });
    window.close();
  }

  async function handleClearSiteData() {
    if (!currentOrigin) return;
    const confirmed = window.confirm(
      `Clear cookies, cache, and storage for ${currentOrigin}?`
    );
    if (!confirmed) return;

    setClearStatus('pending');
    try {
      await chrome.browsingData.remove(
        { origins: [currentOrigin] },
        {
          cookies: true,
          cache: true,
          cacheStorage: true,
          localStorage: true,
          indexedDB: true,
          serviceWorkers: true,
        }
      );
      setClearStatus('done');
    } catch {
      setClearStatus('error');
    } finally {
      setTimeout(() => setClearStatus('idle'), 2500);
    }
  }

  function openOptions() {
    chrome.runtime.openOptionsPage();
  }

  if (loading) {
    return (
      <div className="flex h-[420px] w-[360px] items-center justify-center bg-surface text-slate-400">
        <Loader2 className="animate-spin" size={20} />
      </div>
    );
  }

  return (
    <div className="flex min-h-[420px] w-[360px] flex-col bg-surface font-sans text-slate-100">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-surface-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
            <ExternalLink size={15} />
          </div>
          <span className="text-sm font-semibold tracking-tight">EnvSwitch</span>
        </div>
        <button
          type="button"
          onClick={openOptions}
          aria-label="Open settings"
          title="Settings"
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-surface-raised hover:text-slate-100"
        >
          <Settings size={16} />
        </button>
      </header>

      {/* Status */}
      <div className="px-4 pt-3">
        {match ? (
          <div className="rounded-xl border border-surface-border bg-surface-raised/60 p-3">
            <div className="flex items-center gap-2">
              <ColorDot color={match.environment.color} size={9} />
              <span className="text-sm font-medium text-slate-100">
                {match.project.name}
              </span>
              <span className="text-slate-500">/</span>
              <span className="text-sm font-medium text-slate-100">
                {match.environment.label}
              </span>
            </div>
            <p className="mt-1.5 truncate font-mono text-[11px] text-slate-400">
              {activeTab?.url ? shortenUrl(activeTab.url) : ''}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-surface-border bg-surface-raised/60 p-3">
            <div className="flex items-center gap-2 text-slate-300">
              <CircleAlert size={15} className="text-amber-400" />
              <span className="text-sm font-medium">Unmanaged origin</span>
            </div>
            <p className="mt-1.5 truncate font-mono text-[11px] text-slate-400">
              {currentOrigin ?? 'No active tab URL'}
            </p>
          </div>
        )}
      </div>

      {/* Switch to siblings */}
      {match && (
        <div className="px-4 pt-3">
          <p className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Switch to
          </p>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {siblings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-surface-border px-3 py-2.5 text-xs text-slate-500">
                No other environments in this project yet.
              </p>
            ) : (
              siblings.map((environment) => (
                <button
                  key={environment.id}
                  type="button"
                  onClick={(e) => switchToSibling(environment, e.ctrlKey || e.metaKey)}
                  className="group flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2 text-left transition-colors hover:border-sky-500/40 hover:bg-surface-raised"
                >
                  <span className="flex items-center gap-2">
                    <ColorDot color={environment.color} />
                    <span className="text-sm text-slate-100">{environment.label}</span>
                  </span>
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Open ${environment.label} in a new tab`}
                    title="Open in new tab"
                    onClick={(e) => {
                      e.stopPropagation();
                      switchToSibling(environment, true);
                    }}
                    className="rounded-md p-1 text-slate-500 opacity-0 transition-opacity hover:text-sky-400 group-hover:opacity-100"
                  >
                    <ExternalLink size={13} />
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Jump to a project (unmatched origin) */}
      {!match && projects.length > 0 && (
        <div className="px-4 pt-3">
          <p className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Jump to a project
          </p>
          <div className="mt-1.5 flex flex-col gap-2">
            {projects.map((project) => (
              <div
                key={project.id}
                className="rounded-lg border border-surface-border bg-surface-raised/40 p-2"
              >
                <div className="flex items-center gap-1.5 px-1 pb-1.5 text-xs font-medium text-slate-300">
                  <FolderOpen size={13} className="text-slate-500" />
                  {project.name}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {project.environments.map((environment) => (
                    <button
                      key={environment.id}
                      type="button"
                      onClick={(e) => jumpToEnvironment(environment, e.ctrlKey || e.metaKey)}
                      className="flex items-center gap-1.5 rounded-md border border-surface-border bg-surface px-2 py-1 text-xs text-slate-200 transition-colors hover:border-sky-500/40 hover:bg-surface-raised"
                    >
                      <ColorDot color={environment.color} size={7} />
                      {environment.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1" />

      {/* Footer */}
      <footer className="mt-3 border-t border-surface-border p-3">
        <button
          type="button"
          disabled={!currentOrigin || clearStatus === 'pending'}
          onClick={handleClearSiteData}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {clearStatus === 'pending' && <Loader2 size={13} className="animate-spin" />}
          {clearStatus === 'done' && <CircleCheck size={13} className="text-emerald-400" />}
          {clearStatus === 'error' && <CircleAlert size={13} className="text-red-400" />}
          {clearStatus === 'idle' && <Trash2 size={13} />}
          {clearStatus === 'pending' && 'Clearing…'}
          {clearStatus === 'done' && 'Site data cleared'}
          {clearStatus === 'error' && 'Failed to clear'}
          {clearStatus === 'idle' && 'Clear site data'}
        </button>
      </footer>
    </div>
  );
}
