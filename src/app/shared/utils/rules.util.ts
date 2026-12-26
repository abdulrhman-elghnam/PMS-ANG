import {
  type MaxLengthValidationError,
  type MinLengthValidationError,
  type SchemaPath,
  type ValidationError,
  email,
  maxLength,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import type { Text } from '@core/language/english';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PROJECT_KEY = /^[A-Z][A-Z0-9]{1,9}$/;
const MOST_PASSWORD_BYTES = 72;
const CODE_LENGTH = 6;

export function nameRules(path: SchemaPath<string>, most: number) {
  required(path);
  maxLength(path, most);
  validate(path, ({ value }) => (value() && !value().trim() ? { kind: 'required' } : undefined));
}

export function emailRules(path: SchemaPath<string>) {
  required(path);
  email(path);
  maxLength(path, 254);
}

export function newPasswordRules(path: SchemaPath<string>) {
  required(path);
  minLength(path, 8);
  validate(path, ({ value }) =>
    new TextEncoder().encode(value()).length > MOST_PASSWORD_BYTES
      ? { kind: 'password' }
      : undefined,
  );
}

export function codeRules(path: SchemaPath<string>) {
  required(path);
  validate(path, ({ value }) =>
    value() && value().length !== CODE_LENGTH ? { kind: 'code' } : undefined,
  );
}

export function slugRules(path: SchemaPath<string>) {
  required(path);
  maxLength(path, 50);
  validate(path, ({ value }) => (value() && !SLUG.test(value()) ? { kind: 'slug' } : undefined));
}

export function projectKeyRules(path: SchemaPath<string>) {
  required(path);
  maxLength(path, 10);
  validate(path, ({ value }) =>
    value() && !PROJECT_KEY.test(value()) ? { kind: 'key' } : undefined,
  );
}

export function errorText(error: ValidationError, text: Text): string {
  if (error.message) return error.message;
  switch (error.kind) {
    case 'required':
    case 'email':
    case 'slug':
    case 'key':
    case 'password':
    case 'code':
      return text.rules[error.kind];
    case 'minLength':
      return text.rules.min((error as MinLengthValidationError).minLength);
    case 'maxLength':
      return text.rules.max((error as MaxLengthValidationError).maxLength);
    default:
      return text.rules.other;
  }
}

export function latinDigits(typed: string): string {
  return typed.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

export function codeOf(typed: string): string {
  return latinDigits(typed).replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export function slugOf(name: string): string {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
}

export function projectKeyOf(name: string): string {
  const words = name.toUpperCase().match(/[A-Z][A-Z0-9]*/g) ?? [];
  if (words.length < 2) return (words[0] ?? '').slice(0, 4);
  return words
    .map((word) => word[0])
    .join('')
    .slice(0, 4);
}
