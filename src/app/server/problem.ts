import { HttpErrorResponse } from '@angular/common/http';
import type { Text } from '../language/english';

export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 0,
    readonly fields: Record<string, string> = {},
    readonly wait = 0,
  ) {
    super(message);
  }
}

export function problemOf(error: unknown, text: Text): Problem {
  if (error instanceof Problem) return error;
  if (!(error instanceof HttpErrorResponse)) return new Problem(text.problems.unknown, 500);
  if (!error.status) return new Problem(text.problems.unreachable);

  const body = error.error as { message?: string; fields?: Record<string, string> } | null;
  return new Problem(
    body?.message ?? text.problems.unknown,
    error.status,
    body?.fields,
    Number(error.headers.get('Retry-After')),
  );
}

export function ruleText(field: string, rule: string, text: Text): string {
  const [name, limit] = rule.split('=');
  switch (name) {
    case 'required':
    case 'email':
    case 'slug':
      return text.rules[name];
    case 'min':
    case 'max':
      return text.rules[name](Number(limit));
    case 'projectkey':
      return text.rules.key;
    case 'maxbytes':
      return text.rules.password;
    case 'len':
    case 'number':
      return text.rules.code;
    case 'wrong':
      return field === 'code' ? text.rules.wrongCode : text.rules.wrongPassword;
    default:
      return text.rules.other;
  }
}
