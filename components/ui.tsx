"use client";

import React from "react";

export function Field({
  label,
  hint,
  help,
  children,
}: {
  label: string;
  hint?: string;
  /** Plain-language explanation shown under the control, for first-time users. */
  help?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="label">
        {label}
        {hint && <span className="ml-2 normal-case tracking-normal text-sbx-muted/70">{hint}</span>}
      </label>
      {children}
      {help && <p className="help">{help}</p>}
    </div>
  );
}

/** Large, self-explaining single-choice cards (used where the choice needs context). */
export function ChoiceCards<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: {
    value: T;
    title: string;
    badge?: string;
    body: React.ReactNode;
    example?: React.ReactNode;
  }[];
}) {
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex flex-col justify-start rounded-lg border p-3 text-left transition ${
              active
                ? "border-sbx-accent bg-sbx-accent/5 ring-2 ring-sbx-accent/25"
                : "border-sbx-border bg-sbx-panel2 hover:border-sbx-accent/60"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                  active ? "border-sbx-accent" : "border-sbx-border"
                }`}
              >
                {active && <span className="h-2 w-2 rounded-full bg-sbx-accent" />}
              </span>
              <span className="text-sm font-semibold text-sbx-text">{o.title}</span>
              {o.badge && (
                <span className="rounded-full bg-sbx-good/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sbx-good">
                  {o.badge}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-sbx-muted">{o.body}</p>
            {o.example && (
              <p className="mt-1.5 text-xs leading-relaxed text-sbx-muted/80">
                <span className="font-medium text-sbx-text/80">e.g.</span> {o.example}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  mono,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <input
      className={`input ${mono ? "font-mono" : ""}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      className="input resize-y font-mono leading-relaxed"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** An editable list of short string values (e.g. allowed domains, licenses). */
export function StringList({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const set = (i: number, v: string) => {
    const next = [...values];
    next[i] = v;
    onChange(next);
  };
  const remove = (i: number) => onChange(values.filter((_, j) => j !== i));
  const add = () => onChange([...values, ""]);

  return (
    <div className="space-y-2">
      {values.map((v, i) => (
        <div key={i} className="flex gap-2">
          <input
            className="input font-mono"
            value={v}
            placeholder={placeholder}
            onChange={(e) => set(i, e.target.value)}
          />
          <button
            type="button"
            className="btn-ghost btn-sm shrink-0"
            onClick={() => remove(i)}
            aria-label="Remove"
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={add}>
        + Add
      </button>
    </div>
  );
}

export function Section({
  title,
  subtitle,
  right,
  children,
  defaultOpen = true,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <section className="panel overflow-hidden">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          className="flex items-center gap-2 text-left"
          onClick={() => setOpen((o) => !o)}
        >
          <span className={`text-sbx-muted transition ${open ? "rotate-90" : ""}`}>›</span>
          <span>
            <span className="text-sm font-semibold text-sbx-text">{title}</span>
            {subtitle && <span className="ml-2 text-xs text-sbx-muted">{subtitle}</span>}
          </span>
        </button>
        {right}
      </header>
      {open && <div className="border-t border-sbx-border px-4 py-4">{children}</div>}
    </section>
  );
}

/** A segmented single-choice control (radio group styled as a pill row). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-sbx-border bg-sbx-panel2 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              active
                ? "bg-sbx-accent text-white shadow-sm"
                : "text-sbx-muted hover:text-sbx-text"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-sbx-text">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-sbx-border bg-sbx-panel2 accent-sbx-accent"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
