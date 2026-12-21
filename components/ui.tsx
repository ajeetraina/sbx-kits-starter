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
  /** Details revealed by the "?" button next to the label. */
  help?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5">
        <label className="label mb-0">
          {label}
          {hint && <span className="ml-2 font-normal text-sbx-muted">{hint}</span>}
        </label>
        {help && <HelpButton open={open} onClick={() => setOpen((o) => !o)} label={label} />}
      </div>
      {help && open && <div className="help-panel">{help}</div>}
      {children}
    </div>
  );
}

export function HelpButton({
  open,
  onClick,
  label,
}: {
  open: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="help-btn"
      aria-expanded={open}
      aria-label={`${open ? "Hide" : "Show"} help for ${label}`}
      title={open ? "Hide details" : "What is this?"}
      onClick={onClick}
    >
      ?
    </button>
  );
}

/** A small inline "More options" disclosure for rarely-changed fields. */
export function Disclosure({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-sbx-text underline decoration-sbx-border underline-offset-4 hover:decoration-sbx-ink"
      >
        <Chevron open={open} />
        {label}
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}

export function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 text-sbx-muted transition-transform ${open ? "rotate-90" : ""}`}
      aria-hidden
    >
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One numbered step on the vertical rail (docs.docker.com timeline style).
 * Collapsed, it shows a one-line summary of what was chosen.
 */
export function Step({
  n,
  title,
  summary,
  open,
  onToggle,
  errors = 0,
  last = false,
  onContinue,
  continueLabel,
  idPrefix = "step",
  children,
}: {
  n: number;
  /** DOM id prefix; must be unique per stepper on the page. */
  idPrefix?: string;
  title: string;
  summary?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  errors?: number;
  last?: boolean;
  onContinue?: () => void;
  continueLabel?: string;
  children: React.ReactNode;
}) {
  const id = `${idPrefix}-${n}`;
  return (
    <li className="relative pl-12 sm:pl-14" id={id}>
      {!last && (
        <span aria-hidden className="absolute bottom-[-1.5rem] left-[15px] top-10 w-px bg-sbx-border sm:left-[17px]" />
      )}
      <span
        aria-hidden
        className={`absolute left-0 top-3 grid h-8 w-8 place-items-center rounded-full text-sm font-semibold transition sm:h-9 sm:w-9 ${
          errors > 0
            ? "bg-sbx-bad text-white"
            : open
              ? "bg-sbx-ink text-white"
              : "border border-sbx-border bg-sbx-panel text-sbx-ink"
        }`}
      >
        {n}
      </span>
      <section className="panel overflow-hidden">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className="flex w-full items-center gap-3 px-5 py-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium uppercase tracking-wide text-sbx-muted">
              Step {n}
            </span>
            <span className="block text-base font-semibold text-sbx-ink">{title}</span>
            {!open && summary && (
              <span className="mt-0.5 block truncate text-sm text-sbx-muted">{summary}</span>
            )}
          </span>
          {errors > 0 && (
            <span className="shrink-0 rounded-full bg-sbx-bad/10 px-2 py-0.5 text-xs font-medium text-sbx-bad">
              {errors} to fix
            </span>
          )}
          <Chevron open={open} />
        </button>
        {open && (
          <div id={`${id}-body`} className="border-t border-sbx-border px-5 py-5">
            {children}
            {onContinue && (
              <div className="mt-6 flex justify-end">
                <button type="button" className="btn-primary" onClick={onContinue}>
                  {continueLabel ?? "Continue"} <span aria-hidden>→</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </li>
  );
}

/** A collapsible row inside a step (used for capabilities). */
export function AccordionItem({
  title,
  summary,
  active,
  children,
}: {
  title: string;
  summary: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="border-b border-sbx-border last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 py-3 text-left"
      >
        <Chevron open={open} />
        <span className="flex-1 text-sm font-medium text-sbx-ink">{title}</span>
        <span
          className={`shrink-0 text-xs ${active ? "font-medium text-sbx-good" : "text-sbx-muted"}`}
        >
          {summary}
        </span>
      </button>
      {open && <div className="pb-5 pl-6">{children}</div>}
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
    <div
      role="radiogroup"
      className={`grid gap-3 ${options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
    >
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
                ? "border-sbx-ink bg-white ring-1 ring-sbx-ink"
                : "border-sbx-border bg-white hover:border-sbx-ink/40"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                  active ? "border-sbx-ink" : "border-sbx-border"
                }`}
              >
                {active && <span className="h-2 w-2 rounded-full bg-sbx-ink" />}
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
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-sbx-border bg-white p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              active
                ? "bg-sbx-ink text-white shadow-sm"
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
        className="h-4 w-4 rounded border-sbx-border accent-sbx-ink"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
