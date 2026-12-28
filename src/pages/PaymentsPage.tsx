import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FinancialStatusBadge } from '../components/ui/StatusBadgeHelpers';
import { useSchool } from '../context/SchoolContext';
import type { PaymentMethod } from '../types/school';
import { formatFCFA, PROTOTYPE_REFERENCE_DATE } from '../utils/finance';

export const PaymentsPage: React.FC = () => {
  const {
    students,
    classes,
    guardians,
    financialSummaries,
    selectedAcademicYear,
    settings,
    registerPayment,
    registerFamilyPayment,
    preselectedPaymentStudentId,
    setPreselectedPaymentStudentId,
    navigateToStudent,
    navigateToReceipt,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const initialTargetStudentId = preselectedPaymentStudentId ?? students[0]?.id ?? '';
  const initialSummary = financialSummaries[initialTargetStudentId];
  const initialSuggested =
    initialSummary && initialSummary.overdueAmount > 0
      ? initialSummary.overdueAmount
      : initialSummary && initialSummary.remainingBalance > 0
        ? initialSummary.remainingBalance
        : 50000;

  const [modalOpen, setModalOpen] = useState(Boolean(preselectedPaymentStudentId));
  const [payMode, setPayMode] = useState<'single' | 'family'>('single');

  // Formulaire individuel
  const [selectedStudentId, setSelectedStudentId] = useState(initialTargetStudentId);
  const [amountInput, setAmountInput] = useState(String(initialSuggested));
  const [method, setMethod] = useState<PaymentMethod>('MTN Mobile Money');
  const [payDate, setPayDate] = useState(PROTOTYPE_REFERENCE_DATE);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [allocationTuition, setAllocationTuition] = useState(String(initialSuggested));
  const [allocationOther, setAllocationOther] = useState('0');
  const [errorMsg, setErrorMsg] = useState('');

  // Formulaire familial (multi-enfants)
  const multiChildGuardians = useMemo(() => {
    return guardians.filter(
      (g) => students.filter((s) => s.guardianId === g.id).length >= 2
    );
  }, [guardians, students]);

  const defaultGuardianId = multiChildGuardians[0]?.id ?? guardians[0]?.id ?? '';
  const [selectedGuardianId, setSelectedGuardianId] = useState(defaultGuardianId);

  const computeFamilyDefaults = (guardianId: string) => {
    const children = students.filter(
      (s) => s.guardianId === guardianId && s.academicYear === selectedAcademicYear
    );
    const next: Record<string, string> = {};
    children.forEach((c) => {
      const sum = financialSummaries[c.id];
      const suggested =
        sum && sum.overdueAmount > 0
          ? sum.overdueAmount
          : sum && sum.remainingBalance > 0
            ? Math.min(sum.remainingBalance, 50000)
            : 0;
      next[c.id] = String(suggested);
    });
    return next;
  };

  const [familyAmounts, setFamilyAmounts] = useState<Record<string, string>>(() =>
    computeFamilyDefaults(defaultGuardianId)
  );

  const familyChildren = useMemo(
    () =>
      students.filter(
        (s) =>
          s.guardianId === selectedGuardianId &&
          s.academicYear === selectedAcademicYear
      ),
    [students, selectedGuardianId, selectedAcademicYear]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => s.academicYear === selectedAcademicYear)
      .filter((s) => {
        const cls = classes.find((c) => c.id === s.classId);
        const sum = financialSummaries[s.id];
        const matchQ =
          !q ||
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
          s.matricule.toLowerCase().includes(q);
        const matchCls = classFilter === 'ALL' || s.classId === classFilter;
        const matchStatus =
          statusFilter === 'ALL' || (sum && sum.status === statusFilter);
        return matchQ && matchCls && matchStatus && Boolean(cls);
      });
  }, [
    students,
    classes,
    financialSummaries,
    selectedAcademicYear,
    search,
    classFilter,
    statusFilter,
  ]);

  const currentStudentSummary = financialSummaries[selectedStudentId];

  const handleQuickPreset = (kind: 'partial' | 'full' | 'advance') => {
    if (!currentStudentSummary) return;
    let target = 50000;
    if (kind === 'partial') {
      target =
        currentStudentSummary.overdueAmount > 0
          ? currentStudentSummary.overdueAmount
          : Math.max(25000, Math.round(currentStudentSummary.remainingBalance / 2));
    } else if (kind === 'full') {
      target = Math.max(25000, currentStudentSummary.remainingBalance);
    } else {
      target = currentStudentSummary.remainingBalance + 30000;
    }
    setAmountInput(String(target));
    setAllocationTuition(String(target));
    setAllocationOther('0');
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput) || 0;
    if (!selectedStudentId || numericAmount <= 0) {
      setErrorMsg('Veuillez saisir un montant valide supérieur à 0 FCFA.');
      return;
    }
    const tu = Number(allocationTuition) || 0;
    const ot = Number(allocationOther) || 0;
    if (tu + ot !== numericAmount) {
      setErrorMsg(
        `La ventilation (${formatFCFA(tu + ot)}) doit correspondre au montant total (${formatFCFA(numericAmount)}).`
      );
      return;
    }
    setErrorMsg('');

    const allocations = [];
    if (tu > 0) allocations.push({ feeCategory: 'Scolarité / Tranche', amount: tu });
    if (ot > 0) allocations.push({ feeCategory: 'Transport / Cantine / Autres', amount: ot });

    const created = registerPayment({
      studentId: selectedStudentId,
      amount: numericAmount,
      date: payDate,
      method,
      reference: reference.trim() || undefined,
      note:
        note.trim() ||
        (currentStudentSummary && numericAmount > currentStudentSummary.remainingBalance
          ? 'Paiement incluant un crédit d’avance'
          : undefined),
      allocations,
    });
    setModalOpen(false);
    if (preselectedPaymentStudentId) setPreselectedPaymentStudentId(null);
    setReference('');
    setNote('');
    navigateToReceipt(created.id);
  };

  const handleSubmitFamily = (e: React.FormEvent) => {
    e.preventDefault();
    const items = familyChildren
      .map((child) => {
        const amt = Number(familyAmounts[child.id] || 0);
        return {
          studentId: child.id,
          amount: amt,
          allocations: [{ feeCategory: 'Paiement groupé famille (scolarité)', amount: amt }],
        };
      })
      .filter((i) => i.amount > 0);

    if (items.length === 0) {
      setErrorMsg('Saisissez un montant positif pour au moins un enfant.');
      return;
    }
    setErrorMsg('');
    const created = registerFamilyPayment({
      guardianId: selectedGuardianId,
      date: payDate,
      method,
      reference: reference.trim() || undefined,
      note: note.trim() || undefined,
      items,
    });
    setModalOpen(false);
    if (preselectedPaymentStudentId) setPreselectedPaymentStudentId(null);
    setReference('');
    setNote('');
    if (created.length > 0) {
      navigateToReceipt(created[0].id);
    }
  };

  const familyTotal = familyChildren.reduce(
    (sum, c) => sum + (Number(familyAmounts[c.id]) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Suivi & Enregistrement des paiements
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Paiements partiels, soldes intégraux, avances et paiements groupés multi-enfants (FCFA).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setPayMode('family');
              setFamilyAmounts(computeFamilyDefaults(selectedGuardianId));
              setErrorMsg('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#173B63]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#173B63] shadow-sm hover:bg-[#EAF5FF]"
          >
            <Users className="h-4 w-4 text-[#4A9FE8]" />
            Paiement familial
          </button>
          <button
            type="button"
            onClick={() => {
              setPayMode('single');
              setErrorMsg('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
          >
            <Plus className="h-4 w-4" />
            Enregistrer un paiement
          </button>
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
            placeholder="Rechercher un élève ou matricule..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-[#4A9FE8] focus:outline-none"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Toutes les classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Tous les statuts financiers</option>
          <option value="Soldé">Soldé</option>
          <option value="Avance">Avance</option>
          <option value="À jour (partiel)">À jour (partiel)</option>
          <option value="En retard">En retard</option>
          <option value="Impayé">Impayé</option>
        </select>
      </div>

      {/* Tableau situation paiements */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">ID Élève</th>
                <th className="px-4 py-3.5">Élève</th>
                <th className="px-4 py-3.5">Classe</th>
                <th className="px-4 py-3.5">Année</th>
                <th className="px-4 py-3.5 text-right">Montant attendu</th>
                <th className="px-4 py-3.5 text-right">Déjà payé</th>
                <th className="px-4 py-3.5 text-right">Solde restant</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((st) => {
                const cls = classes.find((c) => c.id === st.classId);
                const sum = financialSummaries[st.id];
                if (!sum) return null;
                return (
                  <tr key={st.id} className="hover:bg-[#EAF5FF]/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#173B63]">
                      {st.matricule}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigateToStudent(st.id)}
                        className="font-semibold text-[#173B63] hover:text-[#4A9FE8] hover:underline"
                      >
                        {st.firstName} {st.lastName}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {cls?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {st.academicYear}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatFCFA(sum.totalExpected)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#20A89A]">
                      {formatFCFA(sum.totalPaid)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#173B63]">
                      {sum.advanceCredit > 0 ? (
                        <span className="text-[#4A9FE8]">
                          Avance +{formatFCFA(sum.advanceCredit)}
                        </span>
                      ) : (
                        formatFCFA(sum.remainingBalance)
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <FinancialStatusBadge status={sum.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPayMode('single');
                          setSelectedStudentId(st.id);
                          const suggested =
                            sum.overdueAmount > 0
                              ? sum.overdueAmount
                              : sum.remainingBalance > 0
                                ? sum.remainingBalance
                                : 25000;
                          setAmountInput(String(suggested));
                          setAllocationTuition(String(suggested));
                          setAllocationOther('0');
                          setErrorMsg('');
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#4A9FE8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#388cd4]"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Encaisser
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Enregistrement Paiement */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          if (preselectedPaymentStudentId) setPreselectedPaymentStudentId(null);
        }}
        title="Enregistrer un paiement scolaire"
        subtitle="Simulation de caisse (aucune transaction bancaire ou Mobile Money réelle n’est exécutée)"
        maxWidthClass="max-w-2xl"
      >
        <div className="mb-5 flex gap-2 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setPayMode('single')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              payMode === 'single'
                ? 'bg-[#173B63] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Paiement individuel (1 élève)
          </button>
          <button
            type="button"
            onClick={() => {
              setPayMode('family');
              setFamilyAmounts(computeFamilyDefaults(selectedGuardianId));
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              payMode === 'family'
                ? 'bg-[#173B63] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Paiement familial (multi-enfants)
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        {payMode === 'single' ? (
          <form onSubmit={handleSubmitSingle} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Élève *
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedStudentId(id);
                  const sum = financialSummaries[id];
                  const val =
                    sum && sum.remainingBalance > 0 ? sum.remainingBalance : 25000;
                  setAmountInput(String(val));
                  setAllocationTuition(String(val));
                  setAllocationOther('0');
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.matricule} — {st.firstName} {st.lastName}
                  </option>
                ))}
              </select>
            </div>

            {currentStudentSummary && (
              <div className="grid grid-cols-3 gap-3 rounded-lg bg-[#EAF5FF]/70 p-3 text-xs">
                <div>
                  <span className="text-slate-500">Total attendu :</span>
                  <p className="font-bold text-[#173B63]">
                    {formatFCFA(currentStudentSummary.totalExpected)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Déjà payé :</span>
                  <p className="font-bold text-[#20A89A]">
                    {formatFCFA(currentStudentSummary.totalPaid)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Solde restant :</span>
                  <p className="font-bold text-amber-700">
                    {formatFCFA(currentStudentSummary.remainingBalance)}
                  </p>
                </div>
              </div>
            )}

            {/* Scénarios rapides */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">
                Scénarios rapides :
              </span>
              <button
                type="button"
                onClick={() => handleQuickPreset('partial')}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#173B63] hover:bg-[#EAF5FF]"
              >
                Paiement partiel
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('full')}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#20A89A] hover:bg-[#20A89A]/10"
              >
                Solder tout le reste
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('advance')}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#4A9FE8] hover:bg-[#EAF5FF]"
              >
                Paiement d’avance (+30 000 F)
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Montant reçu (FCFA) *
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setAllocationTuition(e.target.value);
                    setAllocationOther('0');
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-[#173B63]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mode de paiement *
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
                  Date du paiement
                </label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Référence transaction (optionnel)
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex : MOMO-22997..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Ventilation / Allocation */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="mb-2 text-xs font-bold text-[#173B63] uppercase">
                Ventilation / Affectation du paiement
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Scolarité / Tranches (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={allocationTuition}
                    onChange={(e) => setAllocationTuition(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Transport / Cantine / Autres (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={allocationOther}
                    onChange={(e) => setAllocationOther(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Note (optionnel)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex : Règlement 1ère tranche par le père"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Valider & Générer le reçu
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitFamily} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Famille / Parent multi-enfants *
              </label>
              <select
                value={selectedGuardianId}
                onChange={(e) => {
                  const gId = e.target.value;
                  setSelectedGuardianId(gId);
                  setFamilyAmounts(computeFamilyDefaults(gId));
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {multiChildGuardians.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.fullName} ({g.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#173B63] uppercase">
                  Répartition par enfant ({familyChildren.length})
                </p>
                <Badge variant="turquoise">
                  Total groupé : {formatFCFA(familyTotal)}
                </Badge>
              </div>
              {familyChildren.map((child) => {
                const cls = classes.find((c) => c.id === child.classId);
                const sum = financialSummaries[child.id];
                return (
                  <div
                    key={child.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3 shadow-xs"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#173B63]">
                        {child.firstName} {child.lastName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({cls?.name})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Solde restant :{' '}
                        <strong>
                          {sum ? formatFCFA(sum.remainingBalance) : '—'}
                        </strong>
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={familyAmounts[child.id] ?? '0'}
                      onChange={(e) =>
                        setFamilyAmounts((prev) => ({
                          ...prev,
                          [child.id]: e.target.value,
                        }))
                      }
                      className="w-36 rounded-lg border border-slate-200 px-3 py-1.5 text-right text-sm font-bold text-[#173B63]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  Référence globale
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex : VIR-FAM-2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#20A89A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#198f83]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Valider le paiement familial
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
