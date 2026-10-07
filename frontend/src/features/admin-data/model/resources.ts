import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';

type Schemas = components['schemas'];
export type AdminRecord = Record<string, unknown> & { id: number };
export type ResourceKey = 'departments' | 'users' | 'contracts' | 'shift-types' | 'shifts'
  | 'shift-assignments' | 'roles' | 'notifications' | 'audit-logs';
export type FieldValue = string | boolean | string[];
export type FormValues = Record<string, FieldValue>;
export interface FieldDefinition {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'date' | 'time' | 'textarea' | 'select' | 'checkbox' | 'permissions';
  options?: string[];
  lookup?: 'departments' | 'shift-types';
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  hint?: string;
}
export interface ResourceDefinition {
  key: ResourceKey;
  label: string;
  description: string;
  columns: { key: string; label: string }[];
  filters: FieldDefinition[];
  fields?: FieldDefinition[];
  schema?: z.ZodType<Record<string, unknown>>;
  method?: 'PATCH' | 'PUT';
}

export const permissions = [
  'USER_VIEW_ALL', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT_ALL', 'USER_EDIT', 'USER_ACTIVATE', 'USER_DEACTIVATE',
  'ROLE_VIEW', 'ROLE_ASSIGN', 'ROLE_CREATE', 'ROLE_EDIT', 'ROLE_DELETE', 'DEPARTMENT_VIEW', 'DEPARTMENT_EDIT',
  'DEPARTMENT_ASSIGN_MANAGER', 'SHIFT_VIEW_ALL', 'SHIFT_EDIT_ALL', 'SHIFT_ASSIGN_ALL', 'SHIFT_VIEW', 'SHIFT_ASSIGN',
  'SHIFT_EDIT', 'AUDIT_LOG_VIEW', 'SYSTEM_ADMIN',
] as const satisfies readonly Schemas['UpdateRoleRequest']['permissions'][number][];

export const editSchemas = {
  departments: z.object({ name: z.string().trim().min(1, 'Enter a name.').max(100) }) satisfies z.ZodType<Schemas['UpdateDepartmentRequest']>,
  users: z.object({
    fullName: z.string().trim().min(1, 'Enter a full name.').max(200),
    givenName: z.string().trim().max(100), familyName: z.string().trim().max(100),
    departmentId: z.coerce.number().int().positive('Choose a department.'),
    email: z.email().max(255), personnelId: z.coerce.number().int(),
    jobTitle: z.string().trim().min(1, 'Enter a job title.').max(100),
    preferredLanguage: z.string().trim().min(1).max(10),
  }) satisfies z.ZodType<Schemas['UpdateUserRequest']>,
  contracts: z.object({
    contractType: z.enum(['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN']),
    weeklyDays: z.coerce.number().int().min(1).max(7), weeklyHours: z.coerce.number().int().min(1).max(168),
    validFrom: z.iso.date(), validTo: z.iso.date(), status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED']),
  }).refine(data => data.validTo >= data.validFrom, { message: 'End date must be on or after the start date.', path: ['validTo'] }) satisfies z.ZodType<Schemas['UpdateContractRequest']>,
  'shift-types': z.object({
    name: z.string().trim().min(1).max(100), description: z.string().max(255), colorCode: z.string().max(20),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Enter a valid start time.'),
    durationMinutes: z.coerce.number().int().min(1).max(1440), active: z.boolean(),
  }) satisfies z.ZodType<Schemas['UpdateShiftTypeRequest']>,
  shifts: z.object({
    shiftTypeId: z.coerce.number().int().positive('Choose a shift type.'), date: z.iso.date(),
    requiredWorkers: z.coerce.number().int().min(1), note: z.string().max(500),
  }) satisfies z.ZodType<Schemas['UpdateShiftRequest']>,
  roles: z.object({
    name: z.string().trim().min(1).max(100), description: z.string().max(255),
    managementLevel: z.coerce.number().int().min(0), maxAssignableRoleLevel: z.coerce.number().int().min(0),
    permissions: z.array(z.enum(permissions)).min(1, 'Select at least one permission.'),
  }).refine(data => data.maxAssignableRoleLevel <= data.managementLevel, {
    message: 'Assignment limit cannot exceed the role’s management level.', path: ['maxAssignableRoleLevel'],
  }) satisfies z.ZodType<Schemas['UpdateRoleRequest']>,
};

const departmentFilter: FieldDefinition = { key: 'departmentId', label: 'Department ID', type: 'number', min: 1 };
const activeFilter: FieldDefinition = { key: 'active', label: 'Account status', type: 'select', options: ['true', 'false'] };
const dates: FieldDefinition[] = [{ key: 'dateFrom', label: 'From date', type: 'date' }, { key: 'dateTo', label: 'To date', type: 'date' }];
const column = (key: string, label: string) => ({ key, label });

export const resources: ResourceDefinition[] = [
  { key: 'departments', label: 'Departments', description: 'Department records and organization structure.',
    columns: [column('name', 'Name'), column('createdAt', 'Created')], filters: [{ key: 'name', label: 'Department name' }],
    fields: [{ key: 'name', label: 'Name', required: true, maxLength: 100 }], schema: editSchemas.departments, method: 'PATCH' },
  { key: 'users', label: 'Employees', description: 'Application accounts, departments, and working profiles.',
    columns: [column('fullName', 'Employee'), column('email', 'Email'), column('departmentName', 'Department'), column('active', 'Active'), column('roles', 'Roles')],
    filters: [{ key: 'fullName', label: 'Employee name' }, departmentFilter, activeFilter, { key: 'email', label: 'Email' }],
    fields: [
      { key: 'fullName', label: 'Full name', required: true, maxLength: 200 },
      { key: 'givenName', label: 'Given name', maxLength: 100 }, { key: 'familyName', label: 'Family name', maxLength: 100 },
      { key: 'email', label: 'Email', type: 'email', required: true, maxLength: 255 },
      { key: 'personnelId', label: 'Personnel ID', type: 'number', required: true },
      { key: 'departmentId', label: 'Department', type: 'select', lookup: 'departments', required: true },
      { key: 'jobTitle', label: 'Job title', required: true, maxLength: 100 },
      { key: 'preferredLanguage', label: 'Preferred language', required: true, maxLength: 10 },
    ], schema: editSchemas.users, method: 'PATCH' },
  { key: 'contracts', label: 'Contracts', description: 'Working arrangements and contract validity.',
    columns: [column('userFullName', 'Employee'), column('contractType', 'Type'), column('weeklyHours', 'Hours / week'), column('validFrom', 'From'), column('validTo', 'Until'), column('status', 'Status')],
    filters: [{ key: 'userId', label: 'Employee ID', type: 'number', min: 1 }, { key: 'status', label: 'Status', type: 'select', options: ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'] }],
    fields: [
      { key: 'contractType', label: 'Contract type', type: 'select', options: ['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN'], required: true },
      { key: 'weeklyDays', label: 'Days per week', type: 'number', min: 1, max: 7, required: true },
      { key: 'weeklyHours', label: 'Hours per week', type: 'number', min: 1, max: 168, required: true },
      { key: 'validFrom', label: 'Valid from', type: 'date', required: true }, { key: 'validTo', label: 'Valid until', type: 'date', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'], required: true },
    ], schema: editSchemas.contracts, method: 'PATCH' },
  { key: 'shift-types', label: 'Shift types', description: 'Department-specific shift timing and presentation.',
    columns: [column('name', 'Name'), column('departmentName', 'Department'), column('startTime', 'Starts'), column('durationMinutes', 'Minutes'), column('active', 'Active')],
    filters: [departmentFilter, { key: 'name', label: 'Name' }, { ...activeFilter, label: 'Active' }],
    fields: [
      { key: 'name', label: 'Name', required: true, maxLength: 100 }, { key: 'description', label: 'Description', type: 'textarea', maxLength: 255 },
      { key: 'startTime', label: 'Start time', type: 'time', required: true },
      { key: 'durationMinutes', label: 'Duration in minutes', type: 'number', min: 1, max: 1440, required: true },
      { key: 'colorCode', label: 'Color code', maxLength: 20, hint: 'For example, #206c52.' },
      { key: 'active', label: 'Active', type: 'checkbox' },
    ], schema: editSchemas['shift-types'], method: 'PATCH' },
  { key: 'shifts', label: 'Shifts', description: 'Planned shifts, staffing requirements, and publication state.',
    columns: [column('date', 'Date'), column('departmentName', 'Department'), column('shiftTypeName', 'Type'), column('requiredWorkers', 'Workers'), column('status', 'Status')],
    filters: [departmentFilter, { key: 'status', label: 'Status', type: 'select', options: ['DRAFT', 'OPEN', 'FILLED', 'CANCELLED'] }, ...dates],
    fields: [
      { key: 'shiftTypeId', label: 'Shift type', type: 'select', lookup: 'shift-types', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'requiredWorkers', label: 'Required workers', type: 'number', min: 1, required: true },
      { key: 'note', label: 'Note', type: 'textarea', maxLength: 500 },
    ], schema: editSchemas.shifts, method: 'PATCH' },
  { key: 'shift-assignments', label: 'Assignments', description: 'Employee assignments and their current status.',
    columns: [column('shiftId', 'Shift ID'), column('shiftDate', 'Date'), column('assignedUserFullName', 'Employee'), column('departmentName', 'Department'), column('status', 'Status')],
    filters: [{ key: 'shiftId', label: 'Shift ID', type: 'number', min: 1 }, { key: 'assignedUserId', label: 'Employee ID', type: 'number', min: 1 }, { key: 'status', label: 'Status', type: 'select', options: ['ASSIGNED', 'DECLINED', 'CANCELLED'] }, ...dates] },
  { key: 'roles', label: 'Roles', description: 'Application roles and the permissions they grant.',
    columns: [column('name', 'Role'), column('managementLevel', 'Level'), column('maxAssignableRoleLevel', 'Assignment limit'), column('systemManaged', 'Built-in')], filters: [],
    fields: [
      { key: 'name', label: 'Name', required: true, maxLength: 100 }, { key: 'description', label: 'Description', type: 'textarea', maxLength: 255 },
      { key: 'managementLevel', label: 'Management level', type: 'number', min: 0, required: true },
      { key: 'maxAssignableRoleLevel', label: 'Maximum assignable level', type: 'number', min: 0, required: true },
      { key: 'permissions', label: 'Permissions', type: 'permissions' },
    ], schema: editSchemas.roles, method: 'PUT' },
  { key: 'notifications', label: 'Notifications', description: 'Notifications for the selected employee. Defaults to your account.',
    columns: [column('recipientUserId', 'Recipient ID'), column('title', 'Title'), column('type', 'Type'), column('read', 'Read'), column('createdAt', 'Created')],
    filters: [{ key: 'userId', label: 'Recipient ID', type: 'number', min: 1 }] },
  { key: 'audit-logs', label: 'Audit history', description: 'Recorded application events. Audit entries are read-only.',
    columns: [column('actionType', 'Action'), column('entityType', 'Entity'), column('entityId', 'Entity ID'), column('actorUserId', 'Actor ID'), column('createdAt', 'Created')], filters: [] },
];

export function getResource(key: string | null): ResourceDefinition {
  return resources.find(resource => resource.key === key) ?? resources[0];
}

export function getFormValues(resource: ResourceDefinition, row: AdminRecord): FormValues {
  return Object.fromEntries((resource.fields ?? []).map(field => {
    const value = row[field.key];
    return [field.key, field.type === 'checkbox' ? Boolean(value)
      : field.type === 'permissions' ? (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])
        : String(value ?? '')];
  }));
}

export function canEdit(resource: ResourceDefinition, row: AdminRecord): boolean {
  return Boolean(resource.schema) && !(resource.key === 'roles' && row.systemManaged === true)
    && !(resource.key === 'shifts' && row.status === 'CANCELLED');
}

export function buildUpdate(resource: ResourceDefinition, row: AdminRecord, parsed: Record<string, unknown>): Record<string, unknown> {
  if (resource.method === 'PUT') return parsed;
  return Object.fromEntries(Object.entries(parsed).filter(([key, value]) =>
    JSON.stringify(value) !== JSON.stringify(row[key] ?? (typeof value === 'boolean' ? false : ''))));
}
