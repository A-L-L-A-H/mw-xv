import { describe, expect, it } from 'vitest';
import { calculateMurabahahSchedule, verifyHalalCertificate } from '../src/index.js';

describe('PSAK 102 Murabahah Schedule', () => {
  it('conserves exact integer principal and recognized margin across indivisible tenors', () => {
    const res = calculateMurabahahSchedule({
      acquisitionCostMinor: 100_000_000,
      profitMarginMinor: 17_000_000,
      downPaymentMinor: 10_000_000,
      tenorMonths: 7,
      startDate: '2026-01-15',
    });

    expect(res.totalSalePriceMinor).toBe(117_000_000);
    expect(res.netReceivableMinor).toBe(107_000_000);
    expect(res.installments).toHaveLength(7);
    expect(res.installments[6].dueDate).toBe('2026-08-15');
    expect(res.installments[6].remainingReceivableMinor).toBe(0);

    const totalInstallments = res.installments.reduce((acc, row) => acc + row.installmentMinor, 0);
    const totalMargin = res.installments.reduce((acc, row) => acc + row.recognizedMarginMinor, 0);
    const totalPrincipal = res.installments.reduce((acc, row) => acc + row.principalMinor, 0);
    expect(totalInstallments).toBe(107_000_000);
    expect(totalMargin).toBe(17_000_000);
    expect(totalPrincipal + totalMargin).toBe(107_000_000);
  });

  it('rejects down payment equal to or exceeding total sale price', () => {
    expect(() =>
      calculateMurabahahSchedule({
        acquisitionCostMinor: 50_000,
        profitMarginMinor: 10_000,
        downPaymentMinor: 60_000,
        tenorMonths: 6,
        startDate: '2026-01-01',
      })
    ).toThrow('less than totalSalePriceMinor');
  });
});

describe('BPJPH / MUI Halal Certificate Verification (UU 33/2014)', () => {
  it('accepts valid active BPJPH certificate with zero critical findings', () => {
    const check = verifyHalalCertificate({
      certificateNumber: 'ID31110000123450126',
      status: 'certified',
      certificateExpiry: '2028-12-31',
      criticalFindingsCount: 0,
      referenceDate: '2026-11-28',
    });
    expect(check.valid).toBe(true);
    expect(check.issuer).toBe('BPJPH');
    expect(check.violations).toEqual([]);
  });

  it('rejects expired certificates, invalid formats, and open critical findings', () => {
    const check = verifyHalalCertificate({
      certificateNumber: 'BAD-123',
      status: 'in_progress',
      certificateExpiry: '2026-01-01',
      criticalFindingsCount: 2,
      referenceDate: '2026-11-28',
    });
    expect(check.valid).toBe(false);
    expect(check.issuer).toBe('UNKNOWN');
    expect(check.violations.length).toBe(4);
  });
});
