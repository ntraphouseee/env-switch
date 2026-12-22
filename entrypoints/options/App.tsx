import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Upload,
  Plus,
  FolderPlus,
  Trash2,
  CircleCheck,
  CircleAlert,
  FolderOpen,
  ExternalLink,
} from "lucide-react";
import type { Environment, Project } from "@/types/env";
import {
  createEnvironmentId,
  exportConfig,
  getProjects,
  importConfig,
  saveProjects,
} from "@/utils/storage";
import { EnvironmentRow } from "@/components/EnvironmentRow";

interface Toast {
  kind: "success" | "error";
  message: string;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    getProjects().then((list) => {
      setProjects(list);
      setSelectedId(list[0]?.id ?? null);
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    saveProjects(projects);
  }, [projects, isLoaded]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? null,
    [projects, selectedId],
  );

  function updateSelectedProject(updater: (project: Project) => Project) {
    if (!selectedProject) return;
    setProjects((prev) =>
      prev.map((p) => (p.id === selectedProject.id ? updater(p) : p)),
    );
  }

  function addProject() {
    const newProject: Project = {
      id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: "New Project",
      environments: [],
    };
    setProjects((prev) => [...prev, newProject]);
    setSelectedId(newProject.id);
  }

  function removeProject(id: string) {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    const confirmed = window.confirm(
      `Delete project "${project.name}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
  }

  function addEnvironment() {
    updateSelectedProject((project) => ({
      ...project,
      environments: [
        ...project.environments,
        {
          id: createEnvironmentId(),
          label: "",
          baseUrl: "",
          color: "blue",
        } satisfies Environment,
      ],
    }));
  }

  function updateEnvironment(envId: string, next: Environment) {
    updateSelectedProject((project) => ({
      ...project,
      environments: project.environments.map((e) =>
        e.id === envId ? next : e,
      ),
    }));
  }

  function removeEnvironment(envId: string) {
    updateSelectedProject((project) => ({
      ...project,
      environments: project.environments.filter((e) => e.id !== envId),
    }));
  }

  function handleExport() {
    const json = exportConfig(projects);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "envswitch-config.json";
    a.click();
    URL.revokeObjectURL(url);
    setToast({ kind: "success", message: "Config exported" });
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const confirmed = window.confirm(
      "Importing will replace your current projects and environments. Continue?",
    );
    if (!confirmed) return;

    try {
      const text = await file.text();
      const imported = await importConfig(text);
      setProjects(imported);
      setSelectedId(imported[0]?.id ?? null);
      setToast({
        kind: "success",
        message: `Imported ${imported.length} project(s)`,
      });
    } catch (err) {
      setToast({
        kind: "error",
        message: err instanceof Error ? err.message : "Failed to import config",
      });
    }
  }

  if (!isLoaded) {
    return <div className="min-h-screen bg-surface" />;
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-surface font-sans text-slate-100">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Header */}
        <header className="flex flex-col gap-3 border-b border-surface-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
              <ExternalLink size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight">
                EnvSwitch Settings
              </h1>
              <p className="truncate text-xs text-slate-500">
                Manage projects and environments
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={handleImportClick}
              className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-raised/50 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-surface-raised"
            >
              <Upload size={14} />
              Import
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-raised/50 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-surface-raised"
            >
              <Download size={14} />
              Export
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[220px_1fr]">
          {/* Sidebar */}
          <aside className="flex min-w-0 flex-col gap-2">
            <button
              type="button"
              onClick={addProject}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-surface-border px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-sky-500/40 hover:text-sky-400"
            >
              <FolderPlus size={14} />
              New Project
            </button>

            <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedId(project.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors md:shrink ${
                    selectedId === project.id
                      ? "border border-sky-500/30 bg-sky-500/10 text-sky-200"
                      : "border border-transparent text-slate-300 hover:bg-surface-raised"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <FolderOpen size={14} className="shrink-0 opacity-70" />
                    <span className="truncate">{project.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {project.environments.length}
                  </span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Detail panel */}
          <section className="min-w-0 rounded-xl border border-surface-border bg-surface-raised/30 p-4 sm:p-5">
            {!selectedProject ? (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-slate-500">
                <FolderOpen size={24} />
                <p className="text-sm">
                  No project selected. Create one to get started.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={selectedProject.name}
                    onChange={(e) =>
                      updateSelectedProject((p) => ({
                        ...p,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Project name"
                    className="min-w-0 flex-1 rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm font-medium text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeProject(selectedProject.id)}
                    className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 size={13} />
                    Delete project
                  </button>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      Environments
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    {selectedProject.environments.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-surface-border px-3 py-6 text-center text-xs text-slate-500">
                        No environments yet. Add Local, Staging, or Production
                        below.
                      </p>
                    ) : (
                      selectedProject.environments.map((environment) => (
                        <EnvironmentRow
                          key={environment.id}
                          environment={environment}
                          onChange={(next) =>
                            updateEnvironment(environment.id, next)
                          }
                          onRemove={() => removeEnvironment(environment.id)}
                        />
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={addEnvironment}
                    className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-surface-border px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-sky-500/40 hover:text-sky-400"
                  >
                    <Plus size={14} />
                    Add environment
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed inset-x-4 bottom-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm shadow-lg sm:inset-x-auto sm:right-5 sm:bottom-5 ${
            toast.kind === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {toast.kind === "success" ? (
            <CircleCheck size={15} />
          ) : (
            <CircleAlert size={15} />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
