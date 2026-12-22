import { Trash2 } from "lucide-react";
import type { Environment, EnvColor } from "@/types/env";
import { ColorDot } from "@/components/ColorDot";

const COLOR_OPTIONS: EnvColor[] = [
  "green",
  "yellow",
  "red",
  "blue",
  "purple",
  "gray",
];

interface EnvironmentRowProps {
  environment: Environment;
  onChange: (next: Environment) => void;
  onRemove: () => void;
}

export function EnvironmentRow({
  environment,
  onChange,
  onRemove,
}: EnvironmentRowProps) {
  return (
    <div className="grid grid-cols-1 gap-2 rounded-lg border border-surface-border bg-surface-raised/60 p-2 sm:grid-cols-[1fr_1.6fr_auto_auto] sm:items-center">
      <input
        type="text"
        value={environment.label}
        onChange={(e) => onChange({ ...environment, label: e.target.value })}
        placeholder="Label (e.g. Staging)"
        className="min-w-0 rounded-md border border-surface-border bg-surface px-2 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
      />
      <input
        type="text"
        value={environment.baseUrl}
        onChange={(e) => onChange({ ...environment, baseUrl: e.target.value })}
        placeholder="https://staging.example.com"
        className="min-w-0 rounded-md border border-surface-border bg-surface px-2 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
      />
      <div className="flex items-center gap-1.5">
        <ColorDot color={environment.color} />
        <select
          value={environment.color}
          onChange={(e) =>
            onChange({ ...environment, color: e.target.value as EnvColor })
          }
          className="min-w-0 flex-1 rounded-md border border-surface-border bg-surface px-1.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none sm:flex-none"
        >
          {COLOR_OPTIONS.map((color) => (
            <option key={color} value={color}>
              {color}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove environment"
          title="Remove environment"
          className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 sm:hidden"
        >
          <Trash2 size={15} />
        </button>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove environment"
        title="Remove environment"
        className="hidden shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 sm:block"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
