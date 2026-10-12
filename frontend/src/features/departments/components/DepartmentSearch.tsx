import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextField } from '../../../shared/components/ui/FormField';
import { Button } from '../../../shared/components/ui/Button';

export function DepartmentSearch({ name, onSearch }: { name: string; onSearch: (name: string) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(name);
  return <form className="department-search" onSubmit={event => { event.preventDefault(); onSearch(draft.trim()); }}>
    <TextField label={t('departments.searchLabel')} name="name" value={draft} placeholder={t('departments.searchPlaceholder')}
      onChange={event => setDraft(event.target.value)} />
    <div className="department-search__actions">
      <Button type="submit" variant="secondary">{t('departments.searchAction')}</Button>
      <Button variant="ghost" disabled={!draft && !name} onClick={() => { setDraft(''); onSearch(''); }}>{t('departments.clearSearch')}</Button>
    </div>
  </form>;
}
