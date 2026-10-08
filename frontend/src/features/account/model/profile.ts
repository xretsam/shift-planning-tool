import { z } from 'zod';

export const preferredLanguageSchema = z.string().trim()
  .min(1, 'Enter a language code.')
  .max(10, 'Use a language code with at most 10 characters.');

export function roleLabel(role: string) {
  const labels: Record<string, string> = {
    SYSTEM_ADMIN: 'System administrator', DEPARTMENT_HEAD: 'Department head', EMPLOYEE: 'Employee',
  };
  return labels[role] ?? role;
}
