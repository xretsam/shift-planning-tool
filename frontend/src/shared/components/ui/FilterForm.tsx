import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextField, SelectField } from './FormField';
import { Button } from './Button';

export interface FilterField { name: string; label: string; type?: 'text' | 'number' | 'date' | 'select'; options?: { value: string; label: string }[]; disabled?: boolean; }

export function FilterForm({ fields, values, onApply }: { fields: FilterField[]; values: Record<string, string>; onApply: (values: Record<string, string>) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(values);
  return <form className="resource-filters" onSubmit={event => { event.preventDefault(); onApply(draft); }}>
    {fields.map(field => {
      const props = { name: field.name, label: field.label, value: draft[field.name] ?? '', disabled: field.disabled,
        onChange: (event: { target: { value: string } }) => setDraft(previous => ({ ...previous, [field.name]: event.target.value })) };
      return field.type === 'select' ? <SelectField key={field.name} {...props}>
        <option value="">{t('common.anyOption')}</option>
        {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        {draft[field.name] && !field.options?.some(option => option.value === draft[field.name]) && <option value={draft[field.name]}>{draft[field.name]}</option>}
      </SelectField> : <TextField key={field.name} {...props} type={field.type ?? 'text'} step={field.type === 'number' ? 1 : undefined} />;
    })}
    <div className="resource-actions"><Button type="submit" variant="secondary">{t('common.applyFilters')}</Button>
      <Button variant="ghost" onClick={() => { const cleared = Object.fromEntries(fields.map(field => [field.name, ''])); setDraft(cleared); onApply(cleared); }}>{t('common.clearFilters')}</Button></div>
  </form>;
}
