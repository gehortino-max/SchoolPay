import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  GraduationCap,
  Printer,
  Search,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useSchool } from '../context/SchoolContext';
import type { Payment } from '../types/school';
import { formatDateFR, formatFCFA } from '../utils/finance';

export const ReceiptsPage: React.FC = () => {
  const {
    payments,
    students,
    classes,
    settings,
    financialSummaries,
    selectedAcademicYear,
    selectedReceiptId,
    setSelectedReceiptId,
    addToast,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [localPreviewId, setLocalPreviewId] = useState<string | null>(null);

  const activePreviewId = selectedReceiptId ?? localPreviewId;
  const previewPayment: Payment | null =
    payments.find((p) => p.id === activePreviewId) ?? null;

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => p.academicYear === selectedAcademicYear)
      .filter((p) => {
        const st = students.find((s) => s.id === p.studentId);
        const matchQ =
          !q ||
          p.receiptNumber.toLowerCase().includes(q) ||
          (st &&
            `${st.firstName} ${st.lastName}`.toLowerCase().includes(q)) ||
          (st?.matricule.toLowerCase().includes(q) ?? false);
        const matchMethod = methodFilter === 'ALL' || p.method === methodFilter;
        return matchQ && matchMethod;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, students, selectedAcademicYear, search, methodFilter]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdfDemo = (payment: Payment) => {
    const st = students.find((s) => s.id === payment.studentId);
    const cls = classes.find((c) => c.id === st?.classId);
    const sum = st ? financialSummaries[st.id] : undefined;

    const htmlDoc = `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><title>${payment.receiptNumber}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 36px; color: #173B63; }
  .box { max-width: 720px; margin: 0 auto; border: 2px solid #173B63; border-radius: 12px; padding: 28px; }
  .head { display: flex; justify-content: space-between; border-bottom: 2px solid #EAF5FF; padding-bottom: 16px; margin-bottom: 20px; }
  .amt { background: #EAF5FF; padding: 14px; border-radius: 8px; font-size: 20px; font-weight: bold; margin: 16px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  td, th { padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 13px; }
  .foot { margin-top: 28px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
</style>
</head>
<body>
  <div class="box">
    <div class="head">
      <div><h2>${settings.schoolName}</h2><p>${settings.address} — ${settings.city}, ${settings.country}<br>${settings.phone}</p></div>
      <div style="text-align:right"><h3>REÇU DE PAIEMENT</h3><p><strong>${payment.receiptNumber}</strong><br>Date : ${formatDateFR(payment.date)}</p></div>
    </div>
    <p><strong>Élève :</strong> ${st ? `${st.firstName} ${st.lastName}` : '—'} (${st?.matricule ?? ''})</p>
    <p><strong>Classe :</strong> ${cls?.name ?? '—'} &nbsp;|&nbsp; <strong>Année académique :</strong> ${payment.academicYear}</p>
    <div class="amt">Montant reçu : ${formatFCFA(payment.amount)} (${payment.method})</div>
    <table>
      <tr><th>Désignation</th><th>Montant</th></tr>
      ${payment.allocations.map((a) => `<tr><td>${a.feeCategory}</td><td>${formatFCFA(a.amount)}</td></tr>`).join('')}
      <tr><td><strong>Solde restant après paiement</strong></td><td><strong>${sum ? formatFCFA(sum.remainingBalance) : '—'}</strong></td></tr>
    </table>
    <div class="foot">
      <div>Document généré par ScolaManager (Prototype)</div>
      <div>Comptable : <strong>${payment.recordedBy}</strong></div>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payment.receiptNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      title: `Export reçu ${payment.receiptNumber} téléchargé`,
      description: 'Utilisez « Imprimer » puis « Enregistrer en PDF » pour un PDF officiel.',
      type: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
          Reçus de paiement
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Consultation, aperçu imprimable et export de démonstration des reçus émis.
        </p>
      </div>

      {/* Filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="N° reçu, nom de l’élève, matricule..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-[#4A9FE8] focus:outline-none"
          />
        </div>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">Tous les modes de paiement</option>
          {settings.enabledPaymentMethods.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Liste des reçus */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">N° Reçu</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Élève</th>
                <th className="px-4 py-3.5">Classe</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5 text-right">Montant reçu</th>
                <th className="px-4 py-3.5">Comptable</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((pay) => {
                const st = students.find((s) => s.id === pay.studentId);
                const cls = classes.find((c) => c.id === st?.classId);
                return (
                  <tr key={pay.id} className="hover:bg-[#EAF5FF]/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#173B63]">
                      {pay.receiptNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {formatDateFR(pay.date)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#173B63]">
                      {st ? `${st.firstName} ${st.lastName}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{cls?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="sky">{pay.method}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#20A89A]">
                      {formatFCFA(pay.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {pay.recordedBy}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setLocalPreviewId(pay.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A9FE8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#388cd4]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Aperçu / Imprimer
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Aperçu Reçu Imprimable */}
      <Modal
        open={Boolean(previewPayment)}
        onClose={() => {
          setLocalPreviewId(null);
          setSelectedReceiptId(null);
        }}
        title={`Aperçu du reçu ${previewPayment?.receiptNumber ?? ''}`}
        subtitle="Format imprimable officiel pour remise aux parents"
        maxWidthClass="max-w-2xl"
      >
        {previewPayment && (() => {
          const st = students.find((s) => s.id === previewPayment.studentId);
          const cls = classes.find((c) => c.id === st?.classId);
          const sum = st ? financialSummaries[st.id] : undefined;

          return (
            <div className="space-y-5">
              <div
                id="printable-receipt"
                className="rounded-xl border-2 border-[#173B63]/20 bg-white p-6"
              >
                {/* En-tête école */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#EAF5FF] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#173B63] text-white">
                      <GraduationCap className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#173B63]">
                        {settings.schoolName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {settings.address} • {settings.city}, {settings.country}
                      </p>
                      <p className="text-xs text-slate-500">{settings.phone}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="inline-block rounded-md bg-[#EAF5FF] px-3 py-1 text-xs font-bold tracking-wide text-[#173B63] uppercase">
                      Reçu de paiement
                    </span>
                    <p className="mt-1.5 font-mono text-sm font-bold text-[#173B63]">
                      {previewPayment.receiptNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      Date : {formatDateFR(previewPayment.date)}
                    </p>
                  </div>
                </div>

                {/* Infos élève */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Élève</p>
                    <p className="font-bold text-[#173B63]">
                      {st ? `${st.firstName} ${st.lastName}` : '—'}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {st?.matricule}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Classe & Année</p>
                    <p className="font-bold text-[#173B63]">
                      {cls?.name ?? '—'} — {previewPayment.academicYear}
                    </p>
                    <p className="text-xs text-slate-500">
                      Mode : {previewPayment.method}
                      {previewPayment.reference ? ` (${previewPayment.reference})` : ''}
                    </p>
                  </div>
                </div>

                {/* Montant reçu */}
                <div className="mt-4 flex items-center justify-between rounded-lg bg-[#20A89A]/12 px-4 py-3">
                  <span className="text-sm font-semibold text-[#147A70]">
                    Montant reçu ce jour
                  </span>
                  <span className="text-xl font-extrabold text-[#147A70]">
                    {formatFCFA(previewPayment.amount)}
                  </span>
                </div>

                {/* Détail ventilation */}
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                    Détail de l’affectation
                  </p>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {previewPayment.allocations.map((alloc, i) => (
                      <div
                        key={i}
                        className="flex justify-between px-3.5 py-2 text-sm"
                      >
                        <span className="text-slate-700">{alloc.feeCategory}</span>
                        <span className="font-semibold text-[#173B63]">
                          {formatFCFA(alloc.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Solde restant & signature */}
                <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-4 text-xs">
                  <div>
                    <p className="text-slate-500">
                      Solde restant sur l’année scolaire :
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#173B63]">
                      {sum ? formatFCFA(sum.remainingBalance) : '—'}
                    </p>
                    {previewPayment.note && (
                      <p className="mt-1 text-slate-500 italic">
                        Note : {previewPayment.note}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-slate-500">Le Comptable</p>
                    <p className="mt-4 font-bold text-[#173B63]">
                      {previewPayment.recordedBy}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Cachet & signature — Document de démonstration
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdfDemo(previewPayment)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#173B63] hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Exporter (Démo)
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
                >
                  <Printer className="h-4 w-4" />
                  Imprimer / Enregistrer PDF
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
