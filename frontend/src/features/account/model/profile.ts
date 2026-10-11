import { supportedLanguageCodes } from '../../../shared/i18n/languages.ts';
import '../../../shared/i18n/validation.ts';
import { translate as t } from '../../../shared/i18n/i18n.ts';
import { z } from 'zod';

export const preferredLanguageSchema = z.string().trim()
  .pipe(z.enum(supportedLanguageCodes, { error: 'validation.supportedLanguage' }));

export function roleLabel(role: string) {
  const labels: Record<string, string> = {
    SYSTEM_ADMIN: t("account.systemAdministrator"), DEPARTMENT_HEAD: t("account.departmentHead"), EMPLOYEE: t("account.employee"),
  };
  return labels[role] ?? role;
}
