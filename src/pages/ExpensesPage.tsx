import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Wallet,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { useSchool } from '../context/SchoolContext';
import type { ExpenseCategory, PaymentMethod } from '../types/school';
import { formatDateFR, formatFCFA, PROTOTYPE_REFERENCE_DATE } from '../utils/finance';

export const ExpensesPage: React.FC = () => {
  const {
    expenses,
    expenseCategories,
    selectedAcademicYear,
    settings,
    addExpense,
    toggleExpenseStatus,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Payée' | 'À payer'>('ALL');
  const [addOpen, setAddOpen] = useState(false);

  // Formulaire
  const [date, setDate] = useState(PROTOTYPE_REFERENCE_DATE);
  const [category, setCategory] = useState<ExpenseCategory>('Fournitures scolaires');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [beneficiary, setBeneficiary] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Espèces');
  const [status, setStatus] = useState<'Payée' | 'À payer'>('Payée');

  const yearExpenses = useMemo(
    () => expenses.filter((e) => e.academicYear === selectedAcademicYear),
    [expenses, selectedAcademicYear]
  );

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return yearExpenses
      .filter((e) => {
        const matchQ =
          !q ||
          e.description.toLowerCase().includes(q) ||
          e.beneficiary.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q);
        const matchCat = categoryFilter === 'ALL' || e.category === categoryFilter;
        const matchStatus = statusFilter === 'ALL' || e.status === statusFilter;
        return matchQ && matchCat && matchStatus;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [yearExpenses, search, categoryFilter, statusFilter]);

  const summary = useMemo(() => {
    const total = yearExpenses.reduce((s, e) => s + e.amount, 0);
    const paid = yearExpenses
      .filter((e) => e.status === 'Payée')
      .reduce((s, e) => s + e.amount, 0);
    const unpaid = yearExpenses
      .filter((e) => e.status === 'À payer')
      .reduce((s, e) => s + e.amount, 0);

    const monthMap: Record<string, number> = {};
    yearExpenses.forEach((e) => {
      const m = e.date.slice(0, 7);
      monthMap[m] = (monthMap[m] ?? 0) + e.amount;
    });
    const monthly = Object.entries(monthMap).sort((a, b) =>
      b[0].localeCompare(a[0])
    );
    return { total, paid, unpaid, monthly };
  }, [yearExpenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount) || 0;
    if (!description.trim() || !beneficiary.trim() || numeric <= 0) return;
    addExpense({
      date,
      category,
      description: description.trim(),
      amount: numeric,
      beneficiary: beneficiary.trim(),
      method,
      status,
      recordedBy: settings.accountantName,
    });
    setAddOpen(false);
    setDescription('');
    setAmount('');
    setBeneficiary('');
  };

  const monthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Intl.DateTimeFormat('fr-FR', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Gestion des dépenses
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Suivi des charges de fonctionnement, salaires et règlements ({selectedAcademicYear}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
        >
          <Plus className="h-4 w-4" />
          Nouvelle dépense
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total des dépenses"
          value={formatFCFA(summary.total)}
          subtitle={`${yearExpenses.length} écriture(s) enregistrée(s)`}
          icon={Wallet}
          tone="navy"
        />
        <StatCard
          label="Dépenses payées"
          value={formatFCFA(summary.paid)}
          subtitle="Sorties de caisse / banque validées"
          icon={CheckCircle2}
          tone="turquoise"
        />
        <StatCard
          label="Dépenses à payer"
          value={formatFCFA(summary.unpaid)}
          subtitle="Factures ou charges en attente"
          icon={Clock}
          tone="amber"
        />
      </div>

      {/* Résumé mensuel des dépenses */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold tracking-wide text-[#173B63] uppercase">
          Résumé mensuel des dépenses
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.monthly.map(([ym, total]) => (
            <div
              key={ym}
              className="rounded-lg border border-slate-200 bg-[#EAF5FF]/40 p-3"
            >
              <p className="text-xs font-medium capitalize text-slate-500">
                {monthLabel(ym)}
              </p>
              <p className="mt-1 text-base font-bold text-[#173B63]">
                {formatFCFA(total)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Description, fournisseur..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-[#4A9FE8] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as 'ALL' | ExpenseCategory)
          }
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Toutes les catégories</option>
          {expenseCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | 'Payée' | 'À payer')
          }
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Tous les statuts</option>
          <option value="Payée">Payée</option>
          <option value="À payer">À payer</option>
        </select>
      </div>

      {/* Liste des dépenses */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Catégorie</th>
                <th className="px-4 py-3.5">Description</th>
                <th className="px-4 py-3.5">Bénéficiaire / Fournisseur</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5 text-right">Montant</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-4 py-3.5">Saisi par</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-[#EAF5FF]/40">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    {formatDateFR(exp.date)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="navy">{exp.category}</Badge>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-slate-800">
                    {exp.description}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#173B63]">
                    {exp.beneficiary}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {exp.method}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#173B63]">
                    {formatFCFA(exp.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleExpenseStatus(exp.id)}
                      title="Cliquer pour basculer le statut Payée / À payer"
                    >
                      <Badge
                        variant={exp.status === 'Payée' ? 'turquoise' : 'amber'}
                      >
                        {exp.status}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {exp.recordedBy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nouvelle Dépense */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Enregistrer une nouvelle dépense"
        subtitle={`Année académique ${selectedAcademicYear}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Catégorie *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Montant (FCFA) *
              </label>
              <input
                type="number"
                min={100}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ex : 45000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bénéficiaire / Fournisseur *
              </label>
              <input
                type="text"
                required
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                placeholder="Ex : SBEE Bénin"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mode de paiement
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {settings.enabledPaymentMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Statut de paiement
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'Payée' | 'À payer')
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Payée">Payée</option>
                <option value="À payer">À payer</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description détaillée *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex : Achat de matériel pédagogique"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
            >
              Enregistrer la dépense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
