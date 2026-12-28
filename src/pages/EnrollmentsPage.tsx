import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { useSchool } from '../context/SchoolContext';
import type { Gender } from '../types/school';
import {
  formatDateFR,
  formatFCFA,
  PROTOTYPE_REFERENCE_DATE,
  resolveClassFeeSchedule,
} from '../utils/finance';

export const EnrollmentsPage: React.FC = () => {
  const {
    students,
    classes,
    guardians,
    academicYears,
    enrollments,
    feeSchedules,
    selectedAcademicYear,
    addStudentAndEnroll,
    reenrollStudent,
    navigateToStudent,
  } = useSchool();

  const [mode, setMode] = useState<'new' | 'reenroll'>('new');
  const [historyFilter, setHistoryFilter] = useState<
    'ALL' | 'Nouvelle inscription' | 'Réinscription'
  >('ALL');

  // Formulaire Nouvelle Inscription
  const [newYear, setNewYear] = useState(selectedAcademicYear);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<Gender>('M');
  const [birthDate, setBirthDate] = useState('2015-04-10');
  const [newClassId, setNewClassId] = useState(classes[6]?.id ?? classes[0]?.id ?? '');
  const [guardianMode, setGuardianMode] = useState<'new' | 'existing'>('new');
  const [existingGuardianId, setExistingGuardianId] = useState(guardians[0]?.id ?? '');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('+229 01 ');
  const [guardianRel, setGuardianRel] = useState('Père');
  const [newTransport, setNewTransport] = useState(false);
  const [newCanteen, setNewCanteen] = useState(false);
  const [newNotes, setNewNotes] = useState('');
  const [newError, setNewError] = useState('');

  // Formulaire Réinscription
  const [reStudentId, setReStudentId] = useState(students[0]?.id ?? '');
  const [reYear, setReYear] = useState(selectedAcademicYear);
  const [reClassId, setReClassId] = useState(classes[9]?.id ?? classes[0]?.id ?? '');
  const [reTransport, setReTransport] = useState(false);
  const [reCanteen, setReCanteen] = useState(false);
  const [reNotes, setReNotes] = useState('Passage en classe supérieure');

  const previewNewSchedule = useMemo(() => {
    const cls = classes.find((c) => c.id === newClassId);
    const sch = resolveClassFeeSchedule(cls, newYear, feeSchedules);
    if (!sch) return 0;
    return (
      sch.inscriptionFee +
      sch.tuitionFee +
      sch.examFee +
      sch.otherFee +
      (newTransport ? sch.transportFee : 0) +
      (newCanteen ? sch.canteenFee : 0)
    );
  }, [classes, feeSchedules, newClassId, newYear, newTransport, newCanteen]);

  const previewReSchedule = useMemo(() => {
    const cls = classes.find((c) => c.id === reClassId);
    const sch = resolveClassFeeSchedule(cls, reYear, feeSchedules);
    if (!sch) return 0;
    return (
      sch.inscriptionFee +
      sch.tuitionFee +
      sch.examFee +
      sch.otherFee +
      (reTransport ? sch.transportFee : 0) +
      (reCanteen ? sch.canteenFee : 0)
    );
  }, [classes, feeSchedules, reClassId, reYear, reTransport, reCanteen]);

  const handleNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !newClassId) {
      setNewError('Veuillez remplir le prénom, le nom et la classe.');
      return;
    }
    if (
      guardianMode === 'new' &&
      (!guardianName.trim() || !guardianPhone.trim())
    ) {
      setNewError('Veuillez renseigner les coordonnées du parent ou choisir une famille existante.');
      return;
    }
    setNewError('');
    addStudentAndEnroll({
      student: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
        birthDate,
        birthPlace: 'Cotonou',
        classId: newClassId,
        academicYear: newYear,
        enrollmentStatus: 'Inscrit',
        enrollmentDate: PROTOTYPE_REFERENCE_DATE,
        usesTransport: newTransport,
        usesCanteen: newCanteen,
      },
      guardian:
        guardianMode === 'existing'
          ? { existingGuardianId }
          : {
              fullName: guardianName.trim(),
              relationship: guardianRel,
              phone: guardianPhone.trim(),
              address: 'Cotonou',
              profession: 'Parent d’élève',
            },
      notes: newNotes.trim() || undefined,
    });
    setFirstName('');
    setLastName('');
    setGuardianName('');
    setGuardianPhone('+229 01 ');
    setNewNotes('');
  };

  const handleReenrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reStudentId || !reClassId) return;
    reenrollStudent({
      studentId: reStudentId,
      academicYear: reYear,
      classId: reClassId,
      usesTransport: reTransport,
      usesCanteen: reCanteen,
      notes: reNotes.trim() || undefined,
    });
  };

  const selectedReStudent = students.find((s) => s.id === reStudentId);
  const selectedReCurrentClass = classes.find(
    (c) => c.id === selectedReStudent?.classId
  );

  const filteredHistory = useMemo(
    () =>
      enrollments.filter((en) =>
        historyFilter === 'ALL' ? true : en.type === historyFilter
      ),
    [enrollments, historyFilter]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
          Gestion des inscriptions & réinscriptions
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Distinguez clairement l’enregistrement d’un nouvel élève de la réinscription d’un élève déjà présent dans l’établissement.
        </p>
      </div>

      {/* Sélecteur comparatif visuel */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode('new')}
          className={`flex items-start gap-4 rounded-xl border-2 p-5 text-left transition ${
            mode === 'new'
              ? 'border-[#4A9FE8] bg-[#EAF5FF]/60 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div
            className={`rounded-xl p-3 ${
              mode === 'new'
                ? 'bg-[#4A9FE8] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#173B63]">
                Nouvelle inscription
              </h2>
              <Badge variant="sky">Nouvel élève</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Crée un nouveau dossier élève, génère un nouveau matricule, associe une famille (existante ou nouvelle) et affecte une classe pour {selectedAcademicYear}.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode('reenroll')}
          className={`flex items-start gap-4 rounded-xl border-2 p-5 text-left transition ${
            mode === 'reenroll'
              ? 'border-[#20A89A] bg-[#20A89A]/8 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div
            className={`rounded-xl p-3 ${
              mode === 'reenroll'
                ? 'bg-[#20A89A] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <RefreshCw className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#173B63]">
                Réinscription
              </h2>
              <Badge variant="turquoise">Élève existant</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Conserve l’identifiant et l’historique d’un ancien élève, met à jour son passage en classe supérieure et actualise son échéancier annuel.
            </p>
          </div>
        </button>
      </div>

      {/* Formulaire actif */}
      {mode === 'new' ? (
        <form
          onSubmit={handleNewSubmit}
          className="rounded-xl border border-[#4A9FE8]/40 bg-white p-6 shadow-sm"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#173B63]">
                Formulaire de nouvelle inscription
              </h3>
              <p className="text-xs text-slate-500">
                Un nouveau matricule sera généré automatiquement dès validation.
              </p>
            </div>
            <div className="rounded-lg bg-[#EAF5FF] px-3.5 py-2 text-right">
              <p className="text-[11px] font-medium text-slate-500 uppercase">
                Frais annuels estimés
              </p>
              <p className="text-sm font-bold text-[#173B63]">
                {formatFCFA(previewNewSchedule)}
              </p>
            </div>
          </div>

          {newError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {newError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Année académique *
              </label>
              <select
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                {academicYears.map((y) => (
                  <option key={y.id} value={y.label}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prénom de l’élève *
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex : Nadège"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom de famille *
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex : Kouagou"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sexe
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date de naissance
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Classe d’affectation *
              </label>
              <select
                value={newClassId}
                onChange={(e) => setNewClassId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.cycle})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wide text-[#173B63] uppercase">
                Rattachement familial / Parent
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGuardianMode('new')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    guardianMode === 'new'
                      ? 'bg-[#173B63] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Nouveau parent
                </button>
                <button
                  type="button"
                  onClick={() => setGuardianMode('existing')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    guardianMode === 'existing'
                      ? 'bg-[#173B63] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Famille déjà inscrite (fratrie)
                </button>
              </div>
            </div>

            {guardianMode === 'existing' ? (
              <select
                value={existingGuardianId}
                onChange={(e) => setExistingGuardianId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none md:w-1/2"
              >
                {guardians.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.fullName} — {g.phone}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Nom du parent/tuteur *"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                />
                <input
                  type="text"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="Téléphone (+229 01 ...) *"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                />
                <select
                  value={guardianRel}
                  onChange={(e) => setGuardianRel(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                >
                  <option value="Père">Père</option>
                  <option value="Mère">Mère</option>
                  <option value="Tuteur">Tuteur</option>
                </select>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 p-3.5">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
                <input
                  type="checkbox"
                  checked={newTransport}
                  onChange={(e) => setNewTransport(e.target.checked)}
                />
                Option Transport
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
                <input
                  type="checkbox"
                  checked={newCanteen}
                  onChange={(e) => setNewCanteen(e.target.checked)}
                />
                Option Cantine
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Valider la nouvelle inscription
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleReenrollSubmit}
          className="rounded-xl border border-[#20A89A]/40 bg-white p-6 shadow-sm"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#173B63]">
                Formulaire de réinscription d’un élève existant
              </h3>
              <p className="text-xs text-slate-500">
                Le dossier existant et le matricule sont conservés ; seule l’affectation annuelle est mise à jour.
              </p>
            </div>
            <div className="rounded-lg bg-[#20A89A]/10 px-3.5 py-2 text-right">
              <p className="text-[11px] font-medium text-[#147A70] uppercase">
                Frais annuels calculés
              </p>
              <p className="text-sm font-bold text-[#147A70]">
                {formatFCFA(previewReSchedule)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sélectionner l’élève existant *
              </label>
              <select
                value={reStudentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setReStudentId(id);
                  const st = students.find((x) => x.id === id);
                  if (st) {
                    setReTransport(st.usesTransport);
                    setReCanteen(st.usesCanteen);
                  }
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#20A89A] focus:outline-none"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.matricule} — {st.firstName} {st.lastName}
                  </option>
                ))}
              </select>
              {selectedReStudent && (
                <p className="mt-1 text-xs text-slate-500">
                  Classe précédente :{' '}
                  <strong>{selectedReCurrentClass?.name ?? '—'}</strong>
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Année académique cible *
              </label>
              <select
                value={reYear}
                onChange={(e) => setReYear(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#20A89A] focus:outline-none"
              >
                {academicYears.map((y) => (
                  <option key={y.id} value={y.label}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nouvelle classe *
              </label>
              <select
                value={reClassId}
                onChange={(e) => setReClassId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#20A89A] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.cycle})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Observation administrative
            </label>
            <input
              type="text"
              value={reNotes}
              onChange={(e) => setReNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#20A89A] focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 p-3.5">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
                <input
                  type="checkbox"
                  checked={reTransport}
                  onChange={(e) => setReTransport(e.target.checked)}
                />
                Maintenir / activer Transport
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
                <input
                  type="checkbox"
                  checked={reCanteen}
                  onChange={(e) => setReCanteen(e.target.checked)}
                />
                Maintenir / activer Cantine
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#20A89A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#198f83]"
            >
              <RefreshCw className="h-4 w-4" />
              Valider la réinscription
            </button>
          </div>
        </form>
      )}

      {/* Historique des inscriptions */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-[#173B63]">
            Historique des inscriptions et réinscriptions ({filteredHistory.length})
          </h2>
          <div className="flex gap-2">
            {(['ALL', 'Nouvelle inscription', 'Réinscription'] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    historyFilter === f
                      ? 'bg-[#173B63] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f === 'ALL' ? 'Toutes' : f}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Élève</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Année académique</th>
                <th className="px-4 py-3">Classe</th>
                <th className="px-4 py-3">Enregistré par</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((en) => {
                const st = students.find((s) => s.id === en.studentId);
                const cls = classes.find((c) => c.id === en.classId);
                return (
                  <tr key={en.id} className="hover:bg-[#EAF5FF]/35">
                    <td className="px-4 py-3 text-slate-600">
                      {formatDateFR(en.date)}
                    </td>
                    <td className="px-4 py-3">
                      {st ? (
                        <button
                          type="button"
                          onClick={() => navigateToStudent(st.id)}
                          className="font-semibold text-[#173B63] hover:text-[#4A9FE8] hover:underline"
                        >
                          {st.firstName} {st.lastName}
                        </button>
                      ) : (
                        '—'
                      )}
                      <span className="ml-2 font-mono text-xs text-slate-400">
                        {st?.matricule}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          en.type === 'Réinscription' ? 'turquoise' : 'sky'
                        }
                      >
                        {en.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {en.academicYear}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#173B63]">
                      {cls?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {en.recordedBy}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="turquoise">{en.status}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
