import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  CreditCard,
  Info,
  MessageSquare,
  Search,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FinancialStatusBadge } from '../components/ui/StatusBadgeHelpers';
import { useSchool } from '../context/SchoolContext';
import {
  formatDateFR,
  formatFCFA,
  PROTOTYPE_REFERENCE_DATE,
} from '../utils/finance';

export const ArrearsPage: React.FC = () => {
  const {
    students,
    classes,
    guardians,
    academicYears,
    financialSummaries,
    selectedAcademicYear,
    setSelectedAcademicYear,
    settings,
    navigateToStudent,
    navigateToPaymentForStudent,
    addToast,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Impayé' | 'En retard'>('ALL');
  const [periodFilter, setPeriodFilter] = useState<'ALL' | '30+' | '45+'>('ALL');

  const [reminderStudentId, setReminderStudentId] = useState<string | null>(null);
  const [reminderChannel, setReminderChannel] = useState<'WhatsApp' | 'SMS'>('WhatsApp');
  const [reminderMessage, setReminderMessage] = useState('');

  const overdueRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => s.academicYear === selectedAcademicYear)
      .map((s) => {
        const sum = financialSummaries[s.id];
        const cls = classes.find((c) => c.id === s.classId);
        const guardian = guardians.find((g) => g.id === s.guardianId);
        return { student: s, summary: sum, cls, guardian };
      })
      .filter((item) => item.summary && item.summary.overdueAmount > 0)
      .filter((item) => {
        const matchQ =
          !q ||
          `${item.student.firstName} ${item.student.lastName}`
            .toLowerCase()
            .includes(q) ||
          item.student.matricule.toLowerCase().includes(q);
        const matchClass =
          classFilter === 'ALL' || item.student.classId === classFilter;
        const matchStatus =
          statusFilter === 'ALL' || item.summary.status === statusFilter;
        const matchPeriod =
          periodFilter === 'ALL' ||
          (periodFilter === '30+' && item.summary.overdueDays >= 30) ||
          (periodFilter === '45+' && item.summary.overdueDays >= 45);
        return matchQ && matchClass && matchStatus && matchPeriod;
      })
      .sort((a, b) => b.summary.overdueAmount - a.summary.overdueAmount);
  }, [
    students,
    classes,
    guardians,
    financialSummaries,
    selectedAcademicYear,
    search,
    classFilter,
    statusFilter,
    periodFilter,
  ]);

  const totals = useMemo(() => {
    const allOverdue = Object.values(financialSummaries).reduce(
      (acc, s) => acc + s.overdueAmount,
      0
    );
    const allRemaining = Object.values(financialSummaries).reduce(
      (acc, s) => acc + s.remainingBalance,
      0
    );
    return {
      totalOverdue: allOverdue,
      notYetDue: Math.max(0, allRemaining - allOverdue),
      count: overdueRows.length,
    };
  }, [financialSummaries, overdueRows.length]);

  const openReminderModal = (studentId: string) => {
    const st = students.find((s) => s.id === studentId);
    const cls = classes.find((c) => c.id === st?.classId);
    const guardian = guardians.find((g) => g.id === st?.guardianId);
    const sum = financialSummaries[studentId];
    if (!st || !sum) return;

    const msg = `Bonjour ${guardian?.fullName ?? 'Cher parent'},\n\nSauf erreur de notre part, un montant de ${formatFCFA(sum.overdueAmount)} reste échu depuis le ${formatDateFR(sum.oldestOverdueDate ?? '')} (${sum.overdueDays} jours de retard) pour la scolarité de ${st.firstName} ${st.lastName} (classe de ${cls?.name ?? '—'}, année ${selectedAcademicYear}).\n\nVous pouvez régulariser au secrétariat de ${settings.schoolName} ou via MTN Mobile Money / Moov Money.\n\nCordialement,\nLa Comptabilité — ${settings.schoolName} (${settings.phone})`;

    setReminderStudentId(studentId);
    setReminderMessage(msg);
  };

  const handleCopyReminder = () => {
    navigator.clipboard?.writeText(reminderMessage);
    addToast({
      title: 'Message de rappel copié',
      description: 'Vous pouvez le coller manuellement dans WhatsApp ou votre outil SMS.',
      type: 'info',
    });
  };

  const reminderStudent = students.find((s) => s.id === reminderStudentId);
  const reminderGuardian = guardians.find(
    (g) => g.id === reminderStudent?.guardianId
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
          Gestion des impayés et retards de paiement
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Suivi strict des tranches dont la date d’échéance est dépassée au{' '}
          {formatDateFR(PROTOTYPE_REFERENCE_DATE)}.
        </p>
      </div>

      {/* Règle métier explicite */}
      <div className="flex items-start gap-3 rounded-xl border border-[#4A9FE8]/40 bg-[#EAF5FF] p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#173B63]" />
        <div className="text-sm text-[#173B63]">
          <p className="font-bold">
            Règle métier : Solde restant ≠ Impayé
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
            Un solde restant n’est pas automatiquement un impayé. Actuellement,{' '}
            <strong>{formatFCFA(totals.notYetDue)}</strong> correspondent à des tranches futures (janvier et avril 2027) et ne figurent pas ici. Seuls les{' '}
            <strong className="text-red-700">{formatFCFA(totals.totalOverdue)}</strong> dont l’échéance est dépassée sont classés en impayés.
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Élève ou matricule..."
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
          value={selectedAcademicYear}
          onChange={(e) => setSelectedAcademicYear(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          {academicYears.map((y) => (
            <option key={y.id} value={y.label}>
              Année : {y.label}
            </option>
          ))}
        </select>

        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value as 'ALL' | '30+' | '45+')}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Toutes les périodes de retard</option>
          <option value="30+">Retard ≥ 30 jours</option>
          <option value="45+">Retard ≥ 45 jours</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | 'Impayé' | 'En retard')
          }
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Tous statuts d’impayé</option>
          <option value="En retard">Retard partiel (En retard)</option>
          <option value="Impayé">Aucun versement (Impayé)</option>
        </select>
      </div>

      {/* Tableau des impayés */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Élève</th>
                <th className="px-4 py-3.5">Classe</th>
                <th className="px-4 py-3.5 text-right">Exigible à date</th>
                <th className="px-4 py-3.5 text-right">Payé</th>
                <th className="px-4 py-3.5 text-right">Montant en retard</th>
                <th className="px-4 py-3.5">Échéance dépassée</th>
                <th className="px-4 py-3.5">Retard</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overdueRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Aucun impayé échu ne correspond à ces filtres.
                  </td>
                </tr>
              ) : (
                overdueRows.map(({ student, summary, cls, guardian }) => (
                  <tr key={student.id} className="hover:bg-red-50/30">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigateToStudent(student.id)}
                        className="font-semibold text-[#173B63] hover:text-[#4A9FE8] hover:underline"
                      >
                        {student.firstName} {student.lastName}
                      </button>
                      <p className="text-xs text-slate-500">
                        {guardian?.fullName} • {guardian?.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {cls?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatFCFA(summary.dueToDate)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-[#20A89A]">
                      {formatFCFA(summary.totalPaid)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">
                      {formatFCFA(summary.overdueAmount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {summary.oldestOverdueDate
                        ? formatDateFR(summary.oldestOverdueDate)
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="red">{summary.overdueDays} jours</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <FinancialStatusBadge status={summary.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openReminderModal(student.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Préparer un rappel
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateToPaymentForStudent(student.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#4A9FE8] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#388cd4]"
                          title="Régulariser"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Préparer un rappel parent */}
      <Modal
        open={Boolean(reminderStudentId)}
        onClose={() => setReminderStudentId(null)}
        title="Préparer un message de rappel"
        subtitle={
          reminderStudent && reminderGuardian
            ? `Destinataire : ${reminderGuardian.fullName} (${reminderGuardian.phone})`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <strong>Démonstration uniquement :</strong> Aucun envoi automatique SMS ou WhatsApp n’est effectué par ce prototype. Copiez le message préparé pour le transmettre manuellement.
          </div>

          <div className="flex gap-2">
            {(['WhatsApp', 'SMS'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setReminderChannel(ch)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  reminderChannel === ch
                    ? 'bg-[#173B63] text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                Modèle {ch}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Aperçu du message ({reminderChannel})
            </label>
            <textarea
              rows={7}
              value={reminderMessage}
              onChange={(e) => setReminderMessage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-700 focus:border-[#4A9FE8] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReminderStudentId(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handleCopyReminder}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
            >
              <Copy className="h-4 w-4" />
              Copier le message
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
