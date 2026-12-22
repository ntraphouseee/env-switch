export type EnvColor = 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'gray';

export interface Environment {
  id: string;
  label: string;
  baseUrl: string;
  color: EnvColor;
}

export interface Project {
  id: string;
  name: string;
  environments: Environment[];
}

export interface EnvSwitchStorage {
  projects: Project[];
}

export interface ActiveMatch {
  project: Project;
  environment: Environment;
}
