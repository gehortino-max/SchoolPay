import React, { useState } from 'react';
import { Calendar, Edit3, Plus, Sliders } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useSchool } from '../context/SchoolContext';
import type { ClassFeeSchedule, InstallmentRule } from '../types/school';
import { formatDateFR, formatFCFA } from '../utils/finance';

export const SchoolFeesPage: React.FC = () => {
  const {
    selectedAcademicYear,
    feeCategories,
    toggleFeeCategory,
    feeSchedules,
    updateFeeSchedule,
    installmentRules,
    updateInstallmentRules,
    classes,
    students,
    studentOverrides,
    addStudentOverride,
  } = useSchool();

  const [editingSchedule, setEditingSchedule] = useState<ClassFeeSchedule | null>(null);
  const [draftRules, setDraftRules] = useState<InstallmentRule[]>(installmentRules);
  const [rulesEditing, setRulesEditing] = useState(false);

  // Override individuel
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [ovrStudentId, setOvrStudentId] = useState(students[0]?.id ?? '');
  const [ovrLabel, setOvrLabel] = useState('');
  const [ovrType, setOvrType] = useState<'add' | 'discount'>('discount');
  const [ovrAmount, setOvrAmount] = useState('15000');

  const yearSchedules = feeSchedules.filter(
    (s) => s.academicYear === selectedAcademicYear
  );

  const totalPct = draftRules.reduce((acc, r) => acc + Number(r.percentage || 0), 0);

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchedule) return;
    updateFeeSchedule(editingSchedule.id, {
      inscriptionFee: Number(editingSchedule.inscriptionFee) || 0,
      tuitionFee: Number(editingSchedule.tuitionFee) || 0,
      examFee: Number(editingSchedule.examFee) || 0,
      transportFee: Number(editingSchedule.transportFee) || 0,
      canteenFee: Number(editingSchedule.canteenFee) || 0,
      otherFee: Number(editingSchedule.otherFee) || 0,
      otherFeeLabel: editingSchedule.otherFeeLabel,
    });
    setEditingSchedule(null);
  };

  const handleSaveRules = () => {
    if (totalPct !== 100) return;
    updateInstallmentRules(draftRules);
    setRulesEditing(false);
  };

  const handleCreateOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.abs(Number(ovrAmount) || 0);
    if (!ovrStudentId || !ovrLabel.trim() || numeric <= 0) return;
    addStudentOverride({
      studentId: ovrStudentId,
      academicYear: selectedAcademicYear,
      label: ovrLabel.trim(),
      amount: ovrType === 'discount' ? -numeric : numeric,
    });
    setOverrideOpen(false);
    setOvrLabel('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Configuration des frais scolaires
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Paramétrage par année académique ({selectedAcademicYear}), cycle, classe ou élève, avec échéancier par tranches.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverrideOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
        >
          <Plus className="h-4 w-4" />
          Frais / remise individuelle
        </button>
      </div>

      {/* Catégories de frais */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#173B63]">
            Catégories de frais activées
          </h2>
          <Badge variant="sky">{feeCategories.filter((c) => c.enabled).length} actives</Badge>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {feeCategories.map((cat) => (
            <div
              key={cat.id}
              className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 ${
                cat.enabled
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-100 bg-slate-50 opacity-70'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#173B63]">{cat.label}</p>
                  {cat.optional && <Badge variant="slate">Optionnel</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
              </div>
              <input
                type="checkbox"
                checked={cat.enabled}
                onChange={() => toggleFeeCategory(cat.id)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-[#4A9FE8]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Grilles tarifaires par cycle / classe */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-[#173B63]">
            Grilles tarifaires par cycle et classe ({selectedAcademicYear})
          </h2>
          <p className="text-xs text-slate-500">
            Cliquez sur modifier pour ajuster les montants en FCFA. Les classes d’examen (CM2, 3ème, Terminale) disposent d’une grille spécifique.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Cycle / Classe</th>
                <th className="px-4 py-3 text-right">Inscription</th>
                <th className="px-4 py-3 text-right">Scolarité</th>
                <th className="px-4 py-3 text-right">Examen</th>
                <th className="px-4 py-3 text-right">Transport (opt.)</th>
                <th className="px-4 py-3 text-right">Cantine (opt.)</th>
                <th className="px-4 py-3 text-right">Autres frais</th>
                <th className="px-4 py-3 text-right">Base obligatoire</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {yearSchedules.map((sch) => {
                const cls = classes.find((c) => c.id === sch.classId);
                const mandatoryTotal =
                  sch.inscriptionFee + sch.tuitionFee + sch.examFee + sch.otherFee;
                return (
                  <tr key={sch.id} className="hover:bg-[#EAF5FF]/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#173B63]">
                        {sch.classId === 'ALL_CYCLE'
                          ? `${sch.cycle} (par défaut)`
                          : `${cls?.name ?? sch.classId} (${sch.cycle})`}
                      </p>
                      <p className="text-[11px] text-slate-500">{sch.otherFeeLabel}</p>
                    </td>
                    <td className="px-4 py-3 text-right">{formatFCFA(sch.inscriptionFee)}</td>
                    <td className="px-4 py-3 text-right font-medium text-[#173B63]">
                      {formatFCFA(sch.tuitionFee)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {sch.examFee > 0 ? formatFCFA(sch.examFee) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatFCFA(sch.transportFee)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatFCFA(sch.canteenFee)}
                    </td>
                    <td className="px-4 py-3 text-right">{formatFCFA(sch.otherFee)}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#20A89A]">
                      {formatFCFA(mandatoryTotal)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingSchedule({ ...sch })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Modifier
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configuration des tranches & Aperçu des montants attendus */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4.5 w-4.5 text-[#4A9FE8]" />
              <h2 className="text-base font-semibold text-[#173B63]">
                Configuration des tranches de paiement
              </h2>
            </div>
            {!rulesEditing ? (
              <button
                type="button"
                onClick={() => {
                  setDraftRules(installmentRules);
                  setRulesEditing(true);
                }}
                className="text-xs font-semibold text-[#4A9FE8] hover:underline"
              >
                Ajuster les tranches
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRulesEditing(false)}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={totalPct !== 100}
                  onClick={handleSaveRules}
                  className="rounded-md bg-[#20A89A] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Appliquer
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {(rulesEditing ? draftRules : installmentRules).map((rule, idx) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-[#173B63]">
                    {rule.label}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-[#4A9FE8]" />
                    Échéance :{' '}
                    {rulesEditing ? (
                      <input
                        type="date"
                        value={rule.dueDate}
                        onChange={(e) => {
                          const next = [...draftRules];
                          next[idx] = { ...next[idx], dueDate: e.target.value };
                          setDraftRules(next);
                        }}
                        className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs"
                      />
                    ) : (
                      <strong>{formatDateFR(rule.dueDate)}</strong>
                    )}
                  </p>
                </div>

                {rulesEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={rule.percentage}
                      onChange={(e) => {
                        const next = [...draftRules];
                        next[idx] = {
                          ...next[idx],
                          percentage: Number(e.target.value) || 0,
                        };
                        setDraftRules(next);
                      }}
                      className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-right text-sm font-bold"
                    />
                    <span className="text-sm font-bold text-[#173B63]">%</span>
                  </div>
                ) : (
                  <Badge variant="navy">{rule.percentage} %</Badge>
                )}
              </div>
            ))}
            {rulesEditing && totalPct !== 100 && (
              <p className="text-xs font-semibold text-red-600">
                La somme des tranches doit être égale à 100 % (actuellement {totalPct} %).
              </p>
            )}
          </div>
        </div>

        {/* Ajustements individuels par élève */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-[#173B63]">
            Ajustements et exonérations individuelles ({studentOverrides.length})
          </h2>
          {studentOverrides.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucun frais individuel ou remise spécifique enregistré.
            </p>
          ) : (
            <div className="space-y-2.5">
              {studentOverrides.map((ovr) => {
                const st = students.find((s) => s.id === ovr.studentId);
                return (
                  <div
                    key={ovr.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#173B63]">
                        {st ? `${st.firstName} ${st.lastName}` : 'Élève'}
                      </p>
                      <p className="text-xs text-slate-500">{ovr.label}</p>
                    </div>
                    <Badge variant={ovr.amount < 0 ? 'turquoise' : 'amber'}>
                      {ovr.amount < 0 ? '' : '+'}
                      {formatFCFA(ovr.amount)}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal édition grille tarifaire */}
      <Modal
        open={Boolean(editingSchedule)}
        onClose={() => setEditingSchedule(null)}
        title="Modifier la grille tarifaire"
        subtitle={
          editingSchedule
            ? `${editingSchedule.cycle} — ${editingSchedule.academicYear}`
            : ''
        }
      >
        {editingSchedule && (
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Frais d’inscription (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.inscriptionFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      inscriptionFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Scolarité annuelle (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.tuitionFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      tuitionFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Frais d’examen (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.examFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      examFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Transport scolaire (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.transportFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      transportFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Cantine scolaire (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.canteenFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      canteenFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Autres frais (FCFA)
                </label>
                <input
                  type="number"
                  value={editingSchedule.otherFee}
                  onChange={(e) =>
                    setEditingSchedule({
                      ...editingSchedule,
                      otherFee: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSchedule(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Frais / remise individuelle */}
      <Modal
        open={overrideOpen}
        onClose={() => setOverrideOpen(false)}
        title="Ajouter un frais ou une remise individuelle"
        subtitle={`Année académique ${selectedAcademicYear}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateOverride} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Élève concerné
            </label>
            <select
              value={ovrStudentId}
              onChange={(e) => setOvrStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.matricule} — {st.firstName} {st.lastName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nature
              </label>
              <select
                value={ovrType}
                onChange={(e) => setOvrType(e.target.value as 'add' | 'discount')}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="discount">Remise / Bourse (-)</option>
                <option value="add">Frais supplémentaire (+)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Montant (FCFA)
              </label>
              <input
                type="number"
                min={500}
                required
                value={ovrAmount}
                onChange={(e) => setOvrAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Libellé / Motif *
            </label>
            <input
              type="text"
              required
              value={ovrLabel}
              onChange={(e) => setOvrLabel(e.target.value)}
              placeholder="Ex : Remise fratrie ou Cours d’appui"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOverrideOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white"
            >
              Appliquer à l’élève
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
