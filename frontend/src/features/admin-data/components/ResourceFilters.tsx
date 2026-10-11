import { valueLabel } from '../../../shared/i18n/messages';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../shared/components/ui/Button';
import { SelectField, TextField } from '../../../shared/components/ui/FormField';
import type { ResourceDefinition } from '../model/resources';

interface ResourceFiltersProps {
  resource: ResourceDefinition;
  values: Record<string, string>;
  onApply: (values: Record<string, string>) => void;
}

export function ResourceFilters({ resource, values, onApply }: ResourceFiltersProps) {
  const { t } = useTranslation();
  if (!resource.filters.length) return null;
  return <form className="admin-filters" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onApply(Object.fromEntries(resource.filters.map(field => [field.key, String(form.get(field.key) ?? '').trim()])));
  }}>
    {resource.filters.map(field => field.type === 'select'
      ? <SelectField key={field.key} name={field.key} label={t(field.label)} defaultValue={values[field.key] ?? ''}>
        <option value="">{t("admin.all")}</option>{field.options?.map(option => <option key={option} value={option}>{option === 'true' ? t("admin.active") : option === 'false' ? t("admin.inactive") : valueLabel(option)}</option>)}
      </SelectField>
      : <TextField key={field.key} name={field.key} label={t(field.label)} type={field.type ?? 'text'}
        defaultValue={values[field.key] ?? ''} min={field.min} />)}
    <div className="admin-filters__actions"><Button type="submit" variant="secondary">{t("admin.applyFilters")}</Button>
      <Button variant="ghost" onClick={() => onApply({})}>{t("admin.clear")}</Button></div>
  </form>;
}
