import type { Environment, EnvColor, Project } from '@/types/env';

export const STORAGE_KEY = 'envswitch:projects';

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createProjectId(): string {
  return generateId('proj');
}

export function createEnvironmentId(): string {
  return generateId('env');
}

const VALID_COLORS: EnvColor[] = ['green', 'yellow', 'red', 'blue', 'purple', 'gray'];

export function isValidColor(color: unknown): color is EnvColor {
  return typeof color === 'string' && (VALID_COLORS as string[]).includes(color);
}

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: createProjectId(),
    name: 'My App',
    environments: [
      {
        id: createEnvironmentId(),
        label: 'Local',
        baseUrl: 'http://localhost:3000',
        color: 'green',
      },
      {
        id: createEnvironmentId(),
        label: 'Staging',
        baseUrl: 'https://staging.example.com',
        color: 'yellow',
      },
      {
        id: createEnvironmentId(),
        label: 'Production',
        baseUrl: 'https://example.com',
        color: 'red',
      },
    ],
  },
];

export async function getProjects(): Promise<Project[]> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const projects = result[STORAGE_KEY];
  return Array.isArray(projects) ? (projects as Project[]) : [];
}

export async function saveProjects(projects: Project[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: projects });
}

export async function seedDefaultProjectsIfEmpty(): Promise<void> {
  const existing = await getProjects();
  if (existing.length === 0) {
    await saveProjects(DEFAULT_PROJECTS);
  }
}

export function onProjectsChanged(
  callback: (projects: Project[]) => void
): () => void {
  const listener = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string
  ) => {
    if (areaName !== 'local') return;
    const change = changes[STORAGE_KEY];
    if (!change) return;
    callback(Array.isArray(change.newValue) ? (change.newValue as Project[]) : []);
  };

  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export async function addProject(name: string): Promise<Project> {
  const projects = await getProjects();
  const newProject: Project = {
    id: createProjectId(),
    name: name || 'Untitled Project',
    environments: [],
  };
  await saveProjects([...projects, newProject]);
  return newProject;
}

export async function updateProject(updated: Project): Promise<void> {
  const projects = await getProjects();
  const next = projects.map((p) => (p.id === updated.id ? updated : p));
  await saveProjects(next);
}

export async function deleteProject(id: string): Promise<void> {
  const projects = await getProjects();
  await saveProjects(projects.filter((p) => p.id !== id));
}

function normalizeEnvironment(raw: Partial<Environment>): Environment {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createEnvironmentId(),
    label: typeof raw.label === 'string' && raw.label ? raw.label : 'Environment',
    baseUrl: typeof raw.baseUrl === 'string' ? raw.baseUrl : '',
    color: isValidColor(raw.color) ? raw.color : 'blue',
  };
}

function normalizeProject(raw: Partial<Project>): Project {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createProjectId(),
    name: typeof raw.name === 'string' && raw.name ? raw.name : 'Untitled Project',
    environments: Array.isArray(raw.environments)
      ? raw.environments.map((e) => normalizeEnvironment(e ?? {}))
      : [],
  };
}

export function exportConfig(projects: Project[]): string {
  return JSON.stringify({ version: 1, projects }, null, 2);
}

export async function importConfig(json: string): Promise<Project[]> {
  const parsed = JSON.parse(json);
  const rawProjects: unknown = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.projects)
      ? parsed.projects
      : null;

  if (!rawProjects || !Array.isArray(rawProjects)) {
    throw new Error('Invalid config format: expected a Project[] or { projects: Project[] }.');
  }

  const normalized = (rawProjects as Partial<Project>[]).map(normalizeProject);
  await saveProjects(normalized);
  return normalized;
}
