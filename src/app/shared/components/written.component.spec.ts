import { partsOf } from './written.component';

describe('partsOf', () => {
  it('finds links without the mark that ends the sentence', () => {
    expect(partsOf('See https://example.com/a?b=1.')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', text: 'https://example.com/a?b=1' },
      { kind: 'text', text: '.' },
    ]);
    expect(partsOf('(https://example.com)')[1].text).toBe('https://example.com');
    expect(partsOf('https://example.com/a_(b)')[0].text).toBe('https://example.com/a_(b)');
  });

  it('makes links only of web addresses', () => {
    expect(partsOf('javascript:alert(1)')).toEqual([{ kind: 'text', text: 'javascript:alert(1)' }]);
  });

  it('finds the people of the project and keeps every letter', () => {
    const text = 'Thanks @Omar (QA) and @Omar!\nhttps://example.com';
    const parts = partsOf(text, ['Omar', 'Omar (QA)']);

    expect(parts.filter(({ kind }) => kind === 'person').map((part) => part.text)).toEqual([
      '@Omar (QA)',
      '@Omar',
    ]);
    expect(parts.map((part) => part.text).join('')).toBe(text);
  });
});
