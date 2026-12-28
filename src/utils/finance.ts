import type {
  ClassFeeSchedule,
  InstallmentRule,
  Payment,
  SchoolClass,
  Student,
  StudentFeeOverride,
  StudentFinancialSummary,
  StudentInstallmentStatus,
} from '../types/school';

// Date de référence du prototype (6 décembre 2026) pour distinguer
// clairement les soldes à échoir des impayés réellement échus.
export const PROTOTYPE_REFERENCE_DATE = '2026-12-06';

export function formatFCFA(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(rounded);
  return `${formatted} FCFA`;
}

export function formatNumberFR(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDateFR(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function diffDays(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const from = Date.UTC(fy, fm - 1, fd);
  const to = Date.UTC(ty, tm - 1, td);
  return Math.floor((to - from) / (1000 * 60 * 60 * 24));
}

export function resolveClassFeeSchedule(
  studentClass: SchoolClass | undefined,
  academicYear: string,
  schedules: ClassFeeSchedule[]
): ClassFeeSchedule | undefined {
  if (!studentClass) return undefined;
  const specific = schedules.find(
    (s) => s.academicYear === academicYear && s.classId === studentClass.id
  );
  if (specific) return specific;
  return schedules.find(
    (s) =>
      s.academicYear === academicYear &&
      s.cycle === studentClass.cycle &&
      s.classId === 'ALL_CYCLE'
  );
}

export function computeStudentFinancialSummary(params: {
  student: Student;
  academicYear: string;
  classes: SchoolClass[];
  feeSchedules: ClassFeeSchedule[];
  installmentRules: InstallmentRule[];
  studentOverrides: StudentFeeOverride[];
  payments: Payment[];
  referenceDate?: string;
}): StudentFinancialSummary {
  const {
    student,
    academicYear,
    classes,
    feeSchedules,
    installmentRules,
    studentOverrides,
    payments,
    referenceDate = PROTOTYPE_REFERENCE_DATE,
  } = params;

  const studentClass = classes.find((c) => c.id === student.classId);
  const schedule = resolveClassFeeSchedule(studentClass, academicYear, feeSchedules);

  const inscriptionFee = schedule?.inscriptionFee ?? 0;
  const tuitionFee = schedule?.tuitionFee ?? 0;
  const examFee = schedule?.examFee ?? 0;
  const transportFee = student.usesTransport ? (schedule?.transportFee ?? 0) : 0;
  const canteenFee = student.usesCanteen ? (schedule?.canteenFee ?? 0) : 0;
  const otherFee = schedule?.otherFee ?? 0;

  const overridesTotal = studentOverrides
    .filter((o) => o.studentId === student.id && o.academicYear === academicYear)
    .reduce((acc, item) => acc + item.amount, 0);

  const discount = student.customDiscount ?? 0;

  const rawTotal =
    inscriptionFee +
    tuitionFee +
    examFee +
    transportFee +
    canteenFee +
    otherFee +
    overridesTotal -
    discount;

  const totalExpected = Math.max(0, rawTotal);

  const studentPayments = payments.filter(
    (p) => p.studentId === student.id && p.academicYear === academicYear
  );
  const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);

  const remainingBalance = Math.max(0, totalExpected - totalPaid);
  const advanceCredit = Math.max(0, totalPaid - totalExpected);

  // Construire l'échéancier complet :
  // - Frais d'inscription exigibles à la rentrée (15 sept.)
  // - Autres frais exigibles répartis selon les tranches configurées (40% / 30% / 30%)
  const distributableBase = Math.max(0, totalExpected - inscriptionFee);
  const sortedRules = [...installmentRules];

  interface RawInstallment {
    id: string;
    label: string;
    dueDate: string;
    expectedAmount: number;
  }

  const rawInstallments: RawInstallment[] = [];

  if (inscriptionFee > 0) {
    const yearStart = academicYear.slice(0, 4);
    rawInstallments.push({
      id: 'inst-inscription',
      label: "Frais d'inscription",
      dueDate: `${yearStart}-09-15`,
      expectedAmount: Math.min(inscriptionFee, totalExpected),
    });
  }

  let allocatedSum = 0;
  sortedRules.forEach((rule, idx) => {
    const isLast = idx === sortedRules.length - 1;
    const expectedAmount = isLast
      ? Math.max(0, distributableBase - allocatedSum)
      : Math.round((distributableBase * rule.percentage) / 100);
    allocatedSum += expectedAmount;
    rawInstallments.push({
      id: rule.id,
      label: `${rule.label} (${rule.percentage}%)`,
      dueDate: rule.dueDate,
      expectedAmount,
    });
  });

  // Affecter chronologiquement les paiements reçus aux tranches
  let remainingPaymentPool = totalPaid;
  const installments: StudentInstallmentStatus[] = rawInstallments.map((inst) => {
    const paidForInst = Math.min(inst.expectedAmount, remainingPaymentPool);
    remainingPaymentPool = Math.max(0, remainingPaymentPool - paidForInst);
    const instRemaining = Math.max(0, inst.expectedAmount - paidForInst);
    const isDue = inst.dueDate <= referenceDate;
    const isOverdue = isDue && instRemaining > 0;
    const overdueDays = isOverdue ? Math.max(1, diffDays(inst.dueDate, referenceDate)) : 0;

    return {
      id: inst.id,
      label: inst.label,
      dueDate: inst.dueDate,
      expectedAmount: inst.expectedAmount,
      paidAmount: paidForInst,
      remainingAmount: instRemaining,
      isDue,
      isOverdue,
      overdueDays,
    };
  });

  const dueToDate = installments
    .filter((i) => i.isDue)
    .reduce((sum, i) => sum + i.expectedAmount, 0);

  const overdueAmount = installments
    .filter((i) => i.isOverdue)
    .reduce((sum, i) => sum + i.remainingAmount, 0);

  const notYetDueAmount = Math.max(0, remainingBalance - overdueAmount);

  const overdueInstallments = installments.filter((i) => i.isOverdue);
  const overdueDays = overdueInstallments.reduce(
    (max, i) => Math.max(max, i.overdueDays),
    0
  );
  const oldestOverdueDate =
    overdueInstallments.length > 0 ? overdueInstallments[0].dueDate : null;

  let status: StudentFinancialSummary['status'] = 'À jour (partiel)';
  if (advanceCredit > 0) {
    status = 'Avance';
  } else if (remainingBalance === 0 && totalExpected > 0) {
    status = 'Soldé';
  } else if (overdueAmount > 0 && totalPaid === 0) {
    status = 'Impayé';
  } else if (overdueAmount > 0) {
    status = 'En retard';
  } else {
    status = 'À jour (partiel)';
  }

  return {
    studentId: student.id,
    academicYear,
    inscriptionFee,
    tuitionFee,
    examFee,
    transportFee,
    canteenFee,
    otherFee,
    discount,
    overridesTotal,
    totalExpected,
    totalPaid,
    remainingBalance,
    advanceCredit,
    dueToDate,
    overdueAmount,
    notYetDueAmount,
    overdueDays,
    oldestOverdueDate,
    status,
    installments,
  };
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
