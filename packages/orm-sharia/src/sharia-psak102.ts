export interface MurabahahScheduleInput {
  acquisitionCostMinor: number;
  profitMarginMinor: number;
  downPaymentMinor?: number;
  tenorMonths: number;
  startDate: string;
}

export interface MurabahahInstallment {
  period: number;
  dueDate: string;
  installmentMinor: number;
  principalMinor: number;
  recognizedMarginMinor: number;
  remainingReceivableMinor: number;
}

export interface MurabahahScheduleResult {
  acquisitionCostMinor: number;
  profitMarginMinor: number;
  downPaymentMinor: number;
  totalSalePriceMinor: number;
  netReceivableMinor: number;
  tenorMonths: number;
  installments: MurabahahInstallment[];
}

export interface HalalCertificateCheckInput {
  certificateNumber: string;
  status: string;
  certificateExpiry: string;
  criticalFindingsCount: number;
  referenceDate?: string;
}

export interface HalalCertificateCheckResult {
  valid: boolean;
  issuer: 'BPJPH' | 'MUI' | 'UNKNOWN';
  violations: string[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/u;
const BPJPH_RE = /^ID\d{12,}$/u;
const MUI_RE = /^MUI-[A-Z0-9-]{4,}$/u;

function assertPositiveSafeInt(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive safe integer`);
  }
}

function addMonthsIso(startDate: string, monthOffset: number): string {
  const [yStr, mStr, dStr] = startDate.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1 + monthOffset;
  const day = Number(dStr);
  const date = new Date(Date.UTC(year, monthIndex, day));
  return date.toISOString().slice(0, 10);
}

/**
 * Generates an integer-exact Murabahah installment and margin amortization schedule
 * compliant with PSAK 102 / PSKB 102 disclosure and deferred-margin recognition rules.
 */
export function calculateMurabahahSchedule(input: MurabahahScheduleInput): MurabahahScheduleResult {
  assertPositiveSafeInt(input.acquisitionCostMinor, 'acquisitionCostMinor');
  assertPositiveSafeInt(input.profitMarginMinor, 'profitMarginMinor');
  assertPositiveSafeInt(input.tenorMonths, 'tenorMonths');
  if (!DATE_RE.test(input.startDate)) {
    throw new Error('startDate must use YYYY-MM-DD format');
  }
  const downPaymentMinor = input.downPaymentMinor ?? 0;
  if (!Number.isSafeInteger(downPaymentMinor) || downPaymentMinor < 0) {
    throw new Error('downPaymentMinor must be a non-negative integer');
  }
  const totalSalePriceMinor = input.acquisitionCostMinor + input.profitMarginMinor;
  if (downPaymentMinor >= totalSalePriceMinor) {
    throw new Error('downPaymentMinor must be less than totalSalePriceMinor');
  }
  const netReceivableMinor = totalSalePriceMinor - downPaymentMinor;
  const baseInstallment = Math.floor(netReceivableMinor / input.tenorMonths);
  const baseMargin = Math.floor(input.profitMarginMinor / input.tenorMonths);
  const installments: MurabahahInstallment[] = [];
  let remainingReceivable = netReceivableMinor;
  let accruedMargin = 0;

  for (let period = 1; period <= input.tenorMonths; period++) {
    const isLast = period === input.tenorMonths;
    const installmentMinor = isLast ? remainingReceivable : baseInstallment;
    const recognizedMarginMinor = isLast ? input.profitMarginMinor - accruedMargin : baseMargin;
    const principalMinor = installmentMinor - recognizedMarginMinor;
    remainingReceivable -= installmentMinor;
    accruedMargin += recognizedMarginMinor;
    installments.push({
      period,
      dueDate: addMonthsIso(input.startDate, period),
      installmentMinor,
      principalMinor,
      recognizedMarginMinor,
      remainingReceivableMinor: remainingReceivable,
    });
  }

  return {
    acquisitionCostMinor: input.acquisitionCostMinor,
    profitMarginMinor: input.profitMarginMinor,
    downPaymentMinor,
    totalSalePriceMinor,
    netReceivableMinor,
    tenorMonths: input.tenorMonths,
    installments,
  };
}

/**
 * Validates Halal certification metadata against UU No. 33/2014 & BPJPH / MUI rules.
 */
export function verifyHalalCertificate(
  input: HalalCertificateCheckInput
): HalalCertificateCheckResult {
  const violations: string[] = [];
  const cert = input.certificateNumber.trim();
  const isBpjph = BPJPH_RE.test(cert);
  const isMui = MUI_RE.test(cert);
  const issuer: 'BPJPH' | 'MUI' | 'UNKNOWN' = isBpjph ? 'BPJPH' : isMui ? 'MUI' : 'UNKNOWN';
  if (issuer === 'UNKNOWN') {
    violations.push('Certificate number must match BPJPH (ID...) or MUI (MUI-...) format');
  }
  if (input.status !== 'certified') {
    violations.push(`Halal audit status must be certified (received: ${input.status})`);
  }
  if (!Number.isSafeInteger(input.criticalFindingsCount) || input.criticalFindingsCount !== 0) {
    violations.push('Critical halal compliance findings must be 0');
  }
  const refDate = input.referenceDate ?? new Date().toISOString().slice(0, 10);
  if (!DATE_RE.test(input.certificateExpiry) || !DATE_RE.test(refDate)) {
    violations.push('Dates must use YYYY-MM-DD format');
  } else if (input.certificateExpiry < refDate) {
    violations.push(`Halal certificate expired on ${input.certificateExpiry}`);
  }
  return { valid: violations.length === 0, issuer, violations };
}
