import { describe, it, expect } from 'vitest';
import { extractJSON } from '@/lib/extractJSON';

describe('extractJSON', () => {
  it('strips ```json ... ``` fenced responses from Claude', () => {
    const input = '```json\n{"key": "value"}\n```';
    const result = extractJSON(input);
    expect(result).toBe('{"key": "value"}');
    expect(() => JSON.parse(result)).not.toThrow();
    expect(JSON.parse(result)).toEqual({ key: 'value' });
  });

  it('strips ``` ... ``` fences with no language tag', () => {
    const input = '```\n{"key": "value"}\n```';
    const result = extractJSON(input);
    expect(result).toBe('{"key": "value"}');
    expect(() => JSON.parse(result)).not.toThrow();
    expect(JSON.parse(result)).toEqual({ key: 'value' });
  });

  it('returns bare JSON strings unchanged', () => {
    const input = '{"key": "value"}';
    const result = extractJSON(input);
    expect(result).toBe('{"key": "value"}');
    expect(() => JSON.parse(result)).not.toThrow();
    expect(JSON.parse(result)).toEqual({ key: 'value' });
  });

  it('extracts the first {...} block when surrounded by prose', () => {
    const input = 'Here is your analysis: {"key": "value"} Hope that helps!';
    const result = extractJSON(input);
    expect(() => JSON.parse(result)).not.toThrow();
    expect(JSON.parse(result)).toEqual({ key: 'value' });
  });
});
