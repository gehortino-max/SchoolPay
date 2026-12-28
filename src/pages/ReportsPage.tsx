import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { useSchool } from '../context/SchoolContext';
import { downloadCsv, formatFCFA, PROTOTYPE_REFERENCE_DATE } from '../utils/finance';

const PIE_COLORS = [
  '#173B63',
  '#4A9FE8',
  '#20A89A',
  '#F2B84B',
  '#64748B',
  '#0EA5E9',
  '#8B5CF6',
];

export const ReportsPage: React.FC = () => {
  const {
    students,
    classes,
    payments,
    expenses,
    financialSummaries,
    selectedAcademicYear,
    addToast,
  } = useSchool();

  const [startDate, setStartDate] = useState('2026-09-01');
  const [endDate, setEndDate] = useState(PROTOTYPE_REFERENCE_DATE);
  const [activeReportTab, setActiveReportTab] = useState<
    'overview' | 'byClass' | 'balances' | 'expenses'
  >('overview');

  const filteredPayments = useMemo(
    () =>
      payments.filter(
        (p) =>
          p.academicYear === selectedAcademicYear &&
          p.date >= startDate &&
          p.date <= endDate
      ),
    [payments, selectedAcademicYear, startDate, endDate]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          e.academicYear === selectedAcademicYear &&
          e.date >= startDate &&
          e.date <= endDate
      ),
    [expenses, selectedAcademicYear, startDate, endDate]
  );

  const annualSummary = useMemo(() => {
    const yearStudents = students.filter(
      (s) => s.academicYear === selectedAcademicYear
    );
    const totalExpected = yearStudents.reduce(
      (sum, s) => sum + (financialSummaries[s.id]?.totalExpected ?? 0),
      0
    );
    const totalCollected = filteredPayments.reduce((s, p) => s + p.amount, 0);
    const totalOutstanding = yearStudents.reduce(
      (sum, s) => sum + (financialSummaries[s.id]?.remainingBalance ?? 0),
      0
    );
    const totalOverdue = yearStudents.reduce(
      (sum, s) => sum + (financialSummaries[s.id]?.overdueAmount ?? 0),
      0
    );
    const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);
    return {
      totalExpected,
      totalCollected,
      totalOutstanding,
      totalOverdue,
      totalExpenses,
      netBalance: totalCollected - totalExpenses,
    };
  }, [
    students,
    selectedAcademicYear,
    financialSummaries,
    filteredPayments,
    filteredExpenses,
  ]);

  // Paiements par mois
  const monthlySummary = useMemo(() => {
    const map: Record<string, { month: string; encaissements: number; depenses: number }> = {};
    filteredPayments.forEach((p) => {
      const ym = p.date.slice(0, 7);
      if (!map[ym]) map[ym] = { month: ym, encaissements: 0, depenses: 0 };
      map[ym].encaissements += p.amount;
    });
    filteredExpenses.forEach((e) => {
      const ym = e.date.slice(0, 7);
      if (!map[ym]) map[ym] = { month: ym, encaissements: 0, depenses: 0 };
      map[ym].depenses += e.amount;
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
  }, [filteredPayments, filteredExpenses]);

  // Paiements et soldes par classe
  const classReport = useMemo(() => {
    return classes.map((cls) => {
      const clsStudents = students.filter(
        (s) => s.classId === cls.id && s.academicYear === selectedAcademicYear
      );
      const expected = clsStudents.reduce(
        (s, st) => s + (financialSummaries[st.id]?.totalExpected ?? 0),
        0
      );
      const paid = clsStudents.reduce(
        (s, st) => s + (financialSummaries[st.id]?.totalPaid ?? 0),
        0
      );
      const remaining = clsStudents.reduce(
        (s, st) => s + (financialSummaries[st.id]?.remainingBalance ?? 0),
        0
      );
      const overdue = clsStudents.reduce(
        (s, st) => s + (financialSummaries[st.id]?.overdueAmount ?? 0),
        0
      );
      return {
        className: cls.name,
        cycle: cls.cycle,
        studentsCount: clsStudents.length,
        expected,
        paid,
        remaining,
        overdue,
      };
    });
  }, [classes, students, selectedAcademicYear, financialSummaries]);

  // Dépenses par catégorie
  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    filteredExpenses.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses]);

  const handleExportCsv = () => {
    downloadCsv(
      `rapport-financier-${selectedAcademicYear}.csv`,
      ['Classe', 'Cycle', 'Effectif', 'Attendu (FCFA)', 'Encaissé (FCFA)', 'Solde restant (FCFA)', 'Impayés échus (FCFA)'],
      classReport.map((r) => [
        r.className,
        r.cycle,
        r.studentsCount,
        r.expected,
        r.paid,
        r.remaining,
        r.overdue,
      ])
    );
    addToast({
      title: 'Export CSV généré',
      description: 'Le rapport financier par classe a été téléchargé.',
      type: 'success',
    });
  };

  const handleExportPdfDemo = () => {
    addToast({
      title: 'Export PDF (Démonstration)',
      description: 'Dans la version finale, ce bouton génère un rapport PDF multi-pages signé.',
      type: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Rapports financiers et analytiques
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Synthèses mensuelles, annuelles, par classe et par catégorie de dépenses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#173B63] shadow-sm hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#20A89A]" />
            Exporter CSV / Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdfDemo}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
          >
            <Download className="h-4 w-4" />
            Exporter PDF (Démo)
          </button>
        </div>
      </div>

      {/* Filtres de dates + Onglets */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Synthèse mensuelle & annuelle' },
            { id: 'byClass', label: 'Paiements par classe' },
            { id: 'balances', label: 'Soldes & Impayés' },
            { id: 'expenses', label: 'Dépenses par catégorie' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveReportTab(tab.id as typeof activeReportTab)
              }
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeReportTab === tab.id
                  ? 'bg-[#173B63] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">Période :</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
          <span className="text-slate-400">→</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Résumé financier annuel */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Attendu annuel</p>
          <p className="mt-1 text-base font-bold text-[#173B63]">
            {formatFCFA(annualSummary.totalExpected)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Encaissé période</p>
          <p className="mt-1 text-base font-bold text-[#20A89A]">
            {formatFCFA(annualSummary.totalCollected)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Soldes restants</p>
          <p className="mt-1 text-base font-bold text-amber-700">
            {formatFCFA(annualSummary.totalOutstanding)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Impayés échus</p>
          <p className="mt-1 text-base font-bold text-red-600">
            {formatFCFA(annualSummary.totalOverdue)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Dépenses période</p>
          <p className="mt-1 text-base font-bold text-[#173B63]">
            {formatFCFA(annualSummary.totalExpenses)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#EAF5FF] p-4 shadow-xs">
          <p className="text-[11px] font-medium text-[#173B63] uppercase">Solde net période</p>
          <p
            className={`mt-1 text-base font-bold ${
              annualSummary.netBalance >= 0 ? 'text-[#20A89A]' : 'text-red-600'
            }`}
          >
            {formatFCFA(annualSummary.netBalance)}
          </p>
        </div>
      </div>

      {activeReportTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-[#173B63]">
              Paiements et dépenses par mois
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip formatter={(v) => formatFCFA(Number(v ?? 0))} />
                  <Legend />
                  <Bar dataKey="encaissements" name="Encaissements" fill="#20A89A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="depenses" name="Dépenses" fill="#173B63" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-[#173B63]">
              Résumé financier mensuel détaillé
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5">Mois</th>
                  <th className="py-2.5 text-right">Encaissements</th>
                  <th className="py-2.5 text-right">Dépenses</th>
                  <th className="py-2.5 text-right">Résultat net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlySummary.map((row) => {
                  const net = row.encaissements - row.depenses;
                  return (
                    <tr key={row.month}>
                      <td className="py-3 font-semibold text-[#173B63]">{row.month}</td>
                      <td className="py-3 text-right font-medium text-[#20A89A]">
                        {formatFCFA(row.encaissements)}
                      </td>
                      <td className="py-3 text-right text-slate-700">
                        {formatFCFA(row.depenses)}
                      </td>
                      <td
                        className={`py-3 text-right font-bold ${
                          net >= 0 ? 'text-[#20A89A]' : 'text-red-600'
                        }`}
                      >
                        {formatFCFA(net)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeReportTab === 'byClass' || activeReportTab === 'balances') && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-[#173B63]">
              {activeReportTab === 'byClass'
                ? 'Situation des paiements par classe'
                : 'Soldes restants et impayés échus par classe'}
            </h2>
            <Badge variant="sky">{classReport.length} classes</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Classe</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3 text-center">Élèves</th>
                  <th className="px-4 py-3 text-right">Attendu</th>
                  <th className="px-4 py-3 text-right">Encaissé</th>
                  <th className="px-4 py-3 text-right">Solde restant</th>
                  <th className="px-4 py-3 text-right">Impayés échus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classReport.map((r) => (
                  <tr key={r.className} className="hover:bg-[#EAF5FF]/35">
                    <td className="px-4 py-3 font-semibold text-[#173B63]">{r.className}</td>
                    <td className="px-4 py-3 text-slate-600">{r.cycle}</td>
                    <td className="px-4 py-3 text-center">{r.studentsCount}</td>
                    <td className="px-4 py-3 text-right">{formatFCFA(r.expected)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#20A89A]">
                      {formatFCFA(r.paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-amber-700">
                      {formatFCFA(r.remaining)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">
                      {formatFCFA(r.overdue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReportTab === 'expenses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-[#173B63]">
              Répartition des dépenses par catégorie
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                  >
                    {expenseByCategory.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatFCFA(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-[#4A9FE8]" />
              <h2 className="text-base font-semibold text-[#173B63]">
                Détail par catégorie
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {expenseByCategory.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                      }}
                    />
                    <span className="font-medium text-slate-700">{item.name}</span>
                  </div>
                  <span className="font-bold text-[#173B63]">
                    {formatFCFA(item.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
