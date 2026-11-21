import { describe, expect, it } from 'vitest';
import { formatCep, formatCpf, formatPhone, isValidCpf, parsePositiveId } from './validation';

describe('validation helpers', () => {
  it('accepts valid positive safe integer IDs only', () => {
    expect(parsePositiveId('42')).toBe(42);
    expect(parsePositiveId('0')).toBeNull();
    expect(parsePositiveId('-1')).toBeNull();
    expect(parsePositiveId('1.5')).toBeNull();
    expect(parsePositiveId('12abc')).toBeNull();
    expect(parsePositiveId(String(Number.MAX_SAFE_INTEGER + 1))).toBeNull();
  });

  it('validates CPF check digits', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('529.982.247-24')).toBe(false);
  });

  it('formats Brazilian document and contact values', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25');
    expect(formatCep('18000000')).toBe('18000-000');
    expect(formatPhone('15999999999')).toBe('(15) 99999-9999');
  });
});
