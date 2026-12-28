import React, { useMemo } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Coins,
  CreditCard,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { useSchool } from '../context/SchoolContext';
import type { SchoolCycle } from '../types/school';
import {
  formatDateFR,
  formatFCFA,
  formatNumberFR,
  PROTOTYPE_REFERENCE_DATE,
} from '../utils/finance';

export const DashboardPage: React.FC = () => {
  const {
    students,
    classes,
    payments,
    expenses,
    installmentRules,
    financialSummaries,
    selectedAcademicYear,
    setActiveSection,
    navigateToStudent,
    navigateToReceipt,
  } = useSchool();

  const yearStudents = useMemo(
    () => students.filter((s) => s.academicYear === selectedAcademicYear),
    [students, selectedAcademicYear]
  );

  const yearPayments = useMemo(
    () => payments.filter((p) => p.academicYear === selectedAcademicYear),
    [payments, selectedAcademicYear]
  );

  const yearExpenses = useMemo(
    () => expenses.filter((e) => e.academicYear === selectedAcademicYear),
    [expenses, selectedAcademicYear]
  );

  const kpis = useMemo(() => {
    let totalExpected = 0;
    let totalPaid = 0;
    let totalOutstanding = 0;
    let totalOverdue = 0;
    let overdueStudentsCount = 0;

    yearStudents.forEach((st) => {
      const sum = financialSummaries[st.id];
      if (!sum) return;
      totalExpected += sum.totalExpected;
      totalPaid += sum.totalPaid;
      totalOutstanding += sum.remainingBalance;
      totalOverdue += sum.overdueAmount;
      if (sum.overdueAmount > 0) overdueStudentsCount += 1;
    });

    const totalExpenses = yearExpenses.reduce((acc, e) => acc + e.amount, 0);
    const unpaidExpenses = yearExpenses
      .filter((e) => e.status === 'À payer')
      .reduce((acc, e) => acc + e.amount, 0);

    const collectionRate =
      totalExpected > 0 ? Math.round((totalPaid / totalExpected) * 100) : 0;

    return {
      totalStudents: yearStudents.length,
      activeClasses: classes.length,
      totalExpected,
      totalPaid,
      totalOutstanding,
      totalOverdue,
      overdueStudentsCount,
      notYetDue: Math.max(0, totalOutstanding - totalOverdue),
      totalExpenses,
      unpaidExpenses,
      collectionRate,
    };
  }, [yearStudents, financialSummaries, classes.length, yearExpenses]);

  // Paiements mensuels (Sept à Déc 2026 + prévisionnel / mois existants)
  const monthlyPaymentsData = useMemo(() => {
    const months = [
      { key: '2026-09', label: 'Sept. 2026' },
      { key: '2026-10', label: 'Oct. 2026' },
      { key: '2026-11', label: 'Nov. 2026' },
      { key: '2026-12', label: 'Déc. 2026' },
    ];
    return months.map((m) => {
      const encaisses = yearPayments
        .filter((p) => p.date.startsWith(m.key))
        .reduce((acc, p) => acc + p.amount, 0);
      const depenses = yearExpenses
        .filter((e) => e.date.startsWith(m.key))
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        month: m.label,
        Encaissements: encaisses,
        Dépenses: depenses,
      };
    });
  }, [yearPayments, yearExpenses]);

  // Frais attendus vs Paiements encaissés par cycle
  const expectedVsCollectedByCycle = useMemo(() => {
    const cycles: SchoolCycle[] = ['Primaire', 'Collège', 'Lycée'];
    return cycles.map((cycle) => {
      const cycleClassIds = new Set(
        classes.filter((c) => c.cycle === cycle).map((c) => c.id)
      );
      let attendu = 0;
      let encaisse = 0;
      let impayeEchu = 0;

      yearStudents
        .filter((s) => cycleClassIds.has(s.classId))
        .forEach((s) => {
          const sum = financialSummaries[s.id];
          if (!sum) return;
          attendu += sum.totalExpected;
          encaisse += sum.totalPaid;
          impayeEchu += sum.overdueAmount;
        });

      return {
        cycle,
        'Frais attendus': attendu,
        'Paiements reçus': encaisse,
        'Impayés échus': impayeEchu,
      };
    });
  }, [classes, yearStudents, financialSummaries]);

  const recentPayments = useMemo(
    () =>
      [...yearPayments]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5),
    [yearPayments]
  );

  const upcomingDeadlines = useMemo(
    () =>
      installmentRules.map((rule) => {
        const isPast = rule.dueDate < PROTOTYPE_REFERENCE_DATE;
        return {
          ...rule,
          isPast,
        };
      }),
    [installmentRules]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Tableau de bord financier et administratif
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Vue consolidée pour l’année académique{' '}
            <span className="font-semibold text-[#173B63]">
              {selectedAcademicYear}
            </span>{' '}
            — Situation arrêtée au {formatDateFR(PROTOTYPE_REFERENCE_DATE)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('payments')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#388cd4]"
          >
            <CreditCard className="h-4 w-4" />
            Enregistrer un paiement
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('enrollments')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#173B63] shadow-sm transition hover:bg-slate-50"
          >
            Nouvelle inscription
          </button>
        </div>
      </div>

      {/* KPI Row 1: Academic & Revenue */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total des élèves"
          value={String(kpis.totalStudents)}
          subtitle="Inscrits & réinscrits sur l’année"
          icon={Users}
          tone="navy"
          onClick={() => setActiveSection('students')}
        />
        <StatCard
          label="Classes actives"
          value={String(kpis.activeClasses)}
          subtitle="Primaire, Collège et Lycée"
          icon={BookOpen}
          tone="sky"
          onClick={() => setActiveSection('classes')}
        />
        <StatCard
          label="Frais scolaires attendus"
          value={formatFCFA(kpis.totalExpected)}
          subtitle="Montant annuel brut facturé"
          icon={Coins}
          tone="navy"
          onClick={() => setActiveSection('fees')}
        />
        <StatCard
          label="Paiements reçus"
          value={formatFCFA(kpis.totalPaid)}
          subtitle={`Taux de recouvrement : ${kpis.collectionRate} %`}
          icon={CheckCircle2}
          tone="turquoise"
          onClick={() => setActiveSection('payments')}
        />
      </div>

      {/* KPI Row 2: Balances, Overdue & Expenses */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Soldes restants dus"
          value={formatFCFA(kpis.totalOutstanding)}
          subtitle={`Dont ${formatFCFA(kpis.notYetDue)} non encore échus`}
          icon={TrendingUp}
          tone="amber"
          onClick={() => setActiveSection('payments')}
        />
        <StatCard
          label="Impayés (échéances dépassées)"
          value={formatFCFA(kpis.totalOverdue)}
          subtitle={`${kpis.overdueStudentsCount} élève(s) en retard de paiement`}
          icon={AlertOctagon}
          tone="red"
          onClick={() => setActiveSection('arrears')}
        />
        <StatCard
          label="Total des dépenses"
          value={formatFCFA(kpis.totalExpenses)}
          subtitle={
            kpis.unpaidExpenses > 0
              ? `Dont ${formatFCFA(kpis.unpaidExpenses)} à payer`
              : 'Toutes les dépenses sont réglées'
          }
          icon={Wallet}
          tone="navy"
          onClick={() => setActiveSection('expenses')}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#173B63]">
                Paiements mensuels vs Dépenses
              </h2>
              <p className="text-xs text-slate-500">
                Flux mensuels enregistrés en FCFA (Septembre – Décembre 2026)
              </p>
            </div>
            <Badge variant="sky">FCFA</Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyPaymentsData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatFCFA(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Encaissements"
                  fill="#20A89A"
                  radius={[6, 6, 0, 0]}
                />
                <Bar dataKey="Dépenses" fill="#173B63" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#173B63]">
                Frais attendus vs Paiements reçus par cycle
              </h2>
              <p className="text-xs text-slate-500">
                Comparatif par cycle scolaire et part en retard échu
              </p>
            </div>
            <Badge variant="turquoise">Recouvrement {kpis.collectionRate} %</Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expectedVsCollectedByCycle} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="cycle" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatFCFA(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Frais attendus"
                  fill="#4A9FE8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Paiements reçus"
                  fill="#20A89A"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Impayés échus"
                  fill="#EF4444"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom grid: Recent Activities + Upcoming Deadlines + Important Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent activities */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#173B63]">
              Activités récentes
            </h2>
            <button
              type="button"
              onClick={() => setActiveSection('receipts')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A9FE8] hover:underline"
            >
              Voir tout <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPayments.map((pay) => {
              const st = students.find((s) => s.id === pay.studentId);
              return (
                <div
                  key={pay.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => st && navigateToStudent(st.id)}
                      className="truncate text-sm font-semibold text-[#173B63] hover:text-[#4A9FE8]"
                    >
                      {st ? `${st.firstName} ${st.lastName}` : 'Élève'}
                    </button>
                    <p className="truncate text-xs text-slate-500">
                      {pay.method} • {formatDateFR(pay.date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#20A89A]">
                      +{formatNumberFR(pay.amount)} F
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToReceipt(pay.id)}
                      className="text-[11px] font-medium text-[#4A9FE8] hover:underline"
                    >
                      {pay.receiptNumber}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming payment deadlines */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#173B63]">
              Échéances de paiement
            </h2>
            <CalendarClock className="h-4.5 w-4.5 text-[#4A9FE8]" />
          </div>

          <div className="space-y-3">
            {upcomingDeadlines.map((d) => (
              <div
                key={d.id}
                className={`rounded-lg border p-3 ${
                  d.isPast
                    ? 'border-amber-200 bg-amber-50/60'
                    : 'border-slate-200 bg-[#EAF5FF]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#173B63]">
                    {d.label} ({d.percentage} %)
                  </span>
                  <Badge variant={d.isPast ? 'amber' : 'sky'}>
                    {d.isPast ? 'Échue' : 'À venir'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Date limite : <span className="font-medium">{formatDateFR(d.dueDate)}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Important alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#173B63]">
              Alertes importantes
            </h2>
            <Badge variant="red">Suivi requis</Badge>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5">
              <p className="text-xs font-bold text-red-800 uppercase">
                Impayés échus à relancer
              </p>
              <p className="mt-1 text-sm text-red-900">
                <strong>{kpis.overdueStudentsCount} élèves</strong> présentent un retard sur la 1ère tranche pour un total de{' '}
                <strong>{formatFCFA(kpis.totalOverdue)}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('arrears')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
              >
                Gérer les impayés et rappels <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-lg border border-[#F2B84B]/40 bg-[#F2B84B]/12 p-3.5">
              <p className="text-xs font-bold text-[#9A6708] uppercase">
                Règle financière appliquée
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                Le solde restant total ({formatFCFA(kpis.totalOutstanding)}) inclut{' '}
                <strong>{formatFCFA(kpis.notYetDue)}</strong> non encore exigibles (2ème et 3ème tranches 2027), qui ne sont pas comptés en impayés.
              </p>
            </div>

            {kpis.unpaidExpenses > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-[#173B63]">
                  Dépenses en attente : {formatFCFA(kpis.unpaidExpenses)}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('expenses')}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#4A9FE8] hover:underline"
                >
                  Consulter les dépenses <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
