"use client";

import { useEffect, useRef, useState } from "react";

export type ActionDialogField = {
  name: string;
  label: string;
  type?: "text" | "number" | "currency" | "textarea" | "select";
  initialValue?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  maxLength?: number;
  step?: number;
  options?: { label: string; value: string }[];
};

const formatCurrencyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return digits ? new Intl.NumberFormat("id-ID").format(Number(digits)) : "";
};

export type ActionDialogConfig = {
  title: string;
  description?: string;
  confirmLabel: string;
  danger?: boolean;
  fields?: ActionDialogField[];
  onConfirm: (values: Record<string, string>) => Promise<void>;
};

export function ActionDialog({
  config,
  onCloseAction,
}: {
  config: ActionDialogConfig;
  onCloseAction: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries((config.fields ?? []).map(field => [field.name, field.initialValue ?? ""])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await config.onConfirm(values);
      onCloseAction();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="action-dialog"
      aria-labelledby="action-dialog-title"
      onCancel={event => { event.preventDefault(); if (!busy) onCloseAction(); }}
      onClick={event => { if (event.target === event.currentTarget && !busy) onCloseAction(); }}
    >
      <form onSubmit={submit}>
        <div className="dialog-heading">
          <span className={`dialog-mark${config.danger ? " dialog-mark-danger" : ""}`}>{config.danger ? "!" : "✦"}</span>
          <div><h2 id="action-dialog-title">{config.title}</h2>{config.description && <p>{config.description}</p>}</div>
          <button type="button" className="dialog-close" aria-label="Tutup dialog" disabled={busy} onClick={onCloseAction}>×</button>
        </div>
        {(config.fields ?? []).length > 0 && <div className="dialog-fields">{config.fields?.map((field, index) => (
          <label className="field-label" key={field.name} htmlFor={`dialog-${field.name}`}>{field.label}
            {field.type === "textarea" ? <textarea id={`dialog-${field.name}`} autoFocus={index === 0} required={field.required} maxLength={field.maxLength} placeholder={field.placeholder} value={values[field.name] ?? ""} onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))} />
              : field.type === "select" ? <select id={`dialog-${field.name}`} autoFocus={index === 0} required={field.required} value={values[field.name] ?? ""} onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))}>{field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                : <input id={`dialog-${field.name}`} autoFocus={index === 0} type={field.type === "currency" ? "text" : field.type ?? "text"} inputMode={field.type === "currency" ? "numeric" : undefined} required={field.required} min={field.min} maxLength={field.maxLength} step={field.step ?? (field.type === "number" ? 1 : undefined)} placeholder={field.placeholder} value={field.type === "currency" ? formatCurrencyInput(values[field.name] ?? "") : values[field.name] ?? ""} onChange={event => setValues(current => ({ ...current, [field.name]: field.type === "currency" ? event.target.value.replace(/\D/g, "") : event.target.value }))} />}
          </label>
        ))}</div>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="dialog-actions">
          <button type="button" className="button button-outline" disabled={busy} onClick={onCloseAction}>Batal</button>
          <button type="submit" className={`button ${config.danger ? "button-danger" : "button-primary"}`} disabled={busy}>{busy ? "Memproses…" : config.confirmLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
