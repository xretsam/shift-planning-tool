import { Button } from '../../../shared/components/ui/Button';
import { SelectField, TextField } from '../../../shared/components/ui/FormField';
import type { ResourceDefinition } from '../model/resources';

interface ResourceFiltersProps {
  resource: ResourceDefinition;
  values: Record<string, string>;
  onApply: (values: Record<string, string>) => void;
}

export function ResourceFilters({ resource, values, onApply }: ResourceFiltersProps) {
  if (!resource.filters.length) return null;
  return <form className="admin-filters" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onApply(Object.fromEntries(resource.filters.map(field => [field.key, String(form.get(field.key) ?? '').trim()])));
  }}>
    {resource.filters.map(field => field.type === 'select'
      ? <SelectField key={field.key} name={field.key} label={field.label} defaultValue={values[field.key] ?? ''}>
        <option value="">All</option>{field.options?.map(option => <option key={option} value={option}>{option === 'true' ? 'Active' : option === 'false' ? 'Inactive' : option.replaceAll('_', ' ')}</option>)}
      </SelectField>
      : <TextField key={field.key} name={field.key} label={field.label} type={field.type ?? 'text'}
        defaultValue={values[field.key] ?? ''} min={field.min} />)}
    <div className="admin-filters__actions"><Button type="submit" variant="secondary">Apply filters</Button>
      <Button variant="ghost" onClick={() => onApply({})}>Clear</Button></div>
  </form>;
}
