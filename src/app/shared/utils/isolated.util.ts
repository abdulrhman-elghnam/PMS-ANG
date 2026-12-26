export function isolated(value: unknown): string {
  return `\u2068${typeof value === 'string' ? value : ''}\u2069`;
}
