import { useEffect, useState } from 'react';

interface Props {
  value: string;
  onSave: (value: string) => void;
  disabled: boolean;
  className: string;
  placeholder?: string;
  rows?: number;
  type?: 'text' | 'date';
  maxLength?: number;
  autoFocus?: boolean;
}

export default function EditableText({ value, onSave, disabled, className, placeholder, rows, type = 'text', maxLength, autoFocus }: Props) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const save = () => { if (draft !== value) onSave(draft); };

  if (rows) {
    return <textarea rows={rows} value={draft} disabled={disabled} maxLength={maxLength} placeholder={placeholder} autoFocus={autoFocus} onChange={(event) => setDraft(event.target.value)} onBlur={save} className={className} />;
  }
  return <input type={type} value={draft} disabled={disabled} maxLength={maxLength} placeholder={placeholder} autoFocus={autoFocus} onChange={(event) => setDraft(event.target.value)} onBlur={save} className={className} />;
}
