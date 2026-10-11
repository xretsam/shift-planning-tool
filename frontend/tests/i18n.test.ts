import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import en from '../src/shared/i18n/locales/en.json' with { type: 'json' };
import { i18n, translate, isTranslationKey } from '../src/shared/i18n/i18n.ts';
import { supportedLanguageCodes, resolveLanguage, isSupportedLocale } from '../src/shared/i18n/languages.ts';
import { displayValue, fieldLabel, errorMessage, validationMessage } from '../src/shared/i18n/messages.ts';
import { ApiError } from '../src/shared/api/ApiClient.ts';
import { resources, editSchemas, permissions } from '../src/features/admin-data/model/resources.ts';

test('English initializes before React; unsupported and regional preferences resolve safely', async () => {
  assert.equal(i18n.isInitialized, true);
  assert.deepEqual(supportedLanguageCodes, ['en']);
  for (const input of [null, '', 'ru', 'kk', 'unknown', 'en-US', ' EN ']) assert.equal(resolveLanguage(input), 'en');
  assert.equal(isSupportedLocale('en-GB'), true);
  assert.equal(isSupportedLocale('ru'), false);
  await i18n.changeLanguage('ru');
  assert.equal(i18n.resolvedLanguage, 'en');
  assert.equal(translate('account.title'), 'My profile');
  await i18n.changeLanguage('en');
});

test('interpolated messages and plurals preserve numbers and content', () => {
  assert.equal(translate('admin.recordCount', { count: 1 }), '1 record');
  assert.equal(translate('admin.recordCount', { count: 2 }), '2 records');
  assert.equal(translate('admin.recordTitle', { resource: 'Departments', id: 42 }), 'Departments record #42');
  assert.equal(translate('account.sessionDescription', { email: 'person@example.com' }), 'You’re signed in as person@example.com. End your session on this device when you’re done.');
});

test('resource metadata, backend fields, and permission choices resolve to catalog messages', () => {
  for (const resource of resources) {
    for (const key of [resource.label, resource.description, ...resource.columns.map(column => column.label), ...resource.filters.map(field => field.label), ...(resource.fields ?? []).flatMap(field => field.hint ? [field.label, field.hint] : [field.label])]) {
      assert.ok(isTranslationKey(key), key);
      assert.notEqual(translate(key), key);
    }
  }
  for (const permission of permissions) assert.ok(isTranslationKey(`values.${permission}`));
  assert.equal(fieldLabel('departmentId'), 'Department ID');
  assert.equal(fieldLabel('futureField'), 'futureField');
});

test('enum formatting preserves transport values and user-entered text', () => {
  assert.equal(displayValue('FULL_TIME', 'contractType'), 'Full time');
  assert.equal(displayValue('ACTIVE', 'status'), 'Active');
  assert.equal(displayValue('ACTIVE', 'fullName'), 'ACTIVE');
  assert.equal(displayValue('Operations_AND_Logistics', 'departmentName'), 'Operations_AND_Logistics');
  assert.equal(displayValue(1000, 'personnelId'), '1000');
  assert.equal(displayValue(false), 'No');
  assert.equal(displayValue(null), '—');
});

test('schema errors and backend errors use translated messages', () => {
  const invalid = editSchemas.departments.safeParse({ name: '' });
  assert.equal(invalid.success, false);
  if (!invalid.success) assert.equal(validationMessage(invalid.error.issues[0].message), 'Enter a name.');
  const email = editSchemas.users.safeParse({ fullName: 'A', givenName: '', familyName: '', departmentId: 1, email: 'bad', personnelId: 2, jobTitle: 'Staff', preferredLanguage: 'en' });
  assert.equal(email.success, false);
  if (!email.success) assert.ok(email.error.issues.some(issue => issue.message === 'Enter a valid email address.'));
  assert.equal(errorMessage(new ApiError('Server prose', 400, 'USER_INACTIVE')), 'User is not active');
  assert.equal(errorMessage(new ApiError('Server prose', 503)), 'API request failed with status 503');
  assert.equal(errorMessage(new Error('admin.noChanges')), 'No changes to save.');
});

test('frontend JSX contains no untranslated visible text or accessibility labels', () => {
  const root = new URL('../src/', import.meta.url);
  function files(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
  }
  const violations: string[] = [];
  for (const file of files(root.pathname).filter(file => file.endsWith('.tsx'))) {
    const source = fs.readFileSync(file, 'utf8');
    const syntax = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function walk(node: ts.Node) {
      if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text)) violations.push(`${file}: ${node.text.trim()}`);
      if (ts.isJsxAttribute(node) && ['label', 'title', 'description', 'hint', 'placeholder', 'emptyMessage', 'aria-label', 'alt', 'caption'].includes(node.name.getText(syntax)) && node.initializer && ts.isStringLiteral(node.initializer) && /[A-Za-z]/.test(node.initializer.text)) violations.push(`${file}: ${node.initializer.text}`);
      ts.forEachChild(node, walk);
    }
    walk(syntax);
  }
  assert.deepEqual(violations, []);
  assert.ok(Object.values(en).every(message => typeof message === 'string' && message.length > 0));
});
