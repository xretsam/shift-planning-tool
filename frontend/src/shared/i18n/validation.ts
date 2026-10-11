import { z } from 'zod';
import { translate, isTranslationKey } from './i18n.ts';

z.config({ customError: issue => {
  switch (issue.code) {
    case 'invalid_type': {
      if (issue.expected === 'int') return translate('validation.integer');
      const key = `validation.type.${issue.expected}`;
      return isTranslationKey(key) ? translate('validation.invalidType', { type: translate(key) }) : translate('validation.invalid');
    }
    case 'too_small':
      return translate(issue.origin === 'string' ? 'validation.minLength' : issue.origin === 'array' ? 'validation.minItems' : 'validation.minimum', { minimum: issue.minimum });
    case 'too_big':
      return translate(issue.origin === 'string' ? 'validation.maxLength' : issue.origin === 'array' ? 'validation.maxItems' : 'validation.maximum', { maximum: issue.maximum });
    case 'invalid_format':
      return translate(issue.format === 'email' ? 'validation.email' : issue.format === 'date' ? 'validation.date' : 'validation.invalid');
    case 'invalid_value': return translate('validation.choice');
    default: return translate('validation.invalid');
  }
} });
