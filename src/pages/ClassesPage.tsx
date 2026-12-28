import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Plus,
  Users,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FinancialStatusBadge } from '../components/ui/StatusBadgeHelpers';
import { useSchool } from '../context/SchoolContext';
import type { SchoolCycle } from '../types/school';
import { formatFCFA } from '../utils/finance';

export const ClassesPage: React.FC = () => {
  const {
    classes,
    students,
    guardians,
    financialSummaries,
    selectedAcademicYear,
    selectedClassId,
    setSelectedClassId,
    navigateToStudent,
    addClass,
  } = useSchool();

  const [cycleFilter, setCycleFilter] = useState<'ALL' | SchoolCycle>('ALL');
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState('');
  const [level, setLevel] = useState('6ème');
  const [cycle, setCycle] = useState<SchoolCycle>('Collège');
  const [capacity, setCapacity] = useState('45');
  const [room, setRoom] = useState('');
  const [mainTeacher, setMainTeacher] = useState('');

  const filteredClasses = useMemo(
    () =>
      classes.filter((c) =>
        cycleFilter === 'ALL' ? true : c.cycle === cycleFilter
      ),
    [classes, cycleFilter]
  );

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !level.trim()) return;
    addClass({
      name: name.trim(),
      level: level.trim(),
      cycle,
      capacity: Math.max(10, Number(capacity) || 35),
      room: room.trim() || 'Salle à affecter',
      mainTeacher: mainTeacher.trim() || 'À désigner',
      academicYear: selectedAcademicYear,
    });
    setAddOpen(false);
    setName('');
    setRoom('');
    setMainTeacher('');
  };

  // VUE DÉTAIL DE LA CLASSE
  const selectedClass = classes.find((c) => c.id === selectedClassId);
  if (selectedClass) {
    const classStudents = students.filter(
      (s) =>
        s.classId === selectedClass.id &&
        s.academicYear === selectedAcademicYear
    );
    const totalExpected = classStudents.reduce(
      (sum, s) => sum + (financialSummaries[s.id]?.totalExpected ?? 0),
      0
    );
    const totalPaid = classStudents.reduce(
      (sum, s) => sum + (financialSummaries[s.id]?.totalPaid ?? 0),
      0
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedClassId(null)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#173B63] shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux classes
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-[#173B63]">
                  Classe de {selectedClass.name}
                </h1>
                <Badge variant="sky">{selectedClass.cycle}</Badge>
                <Badge variant="navy">Niveau : {selectedClass.level}</Badge>
              </div>
              <p className="mt-1.5 text-sm text-slate-500">
                Professeur / Maître principal :{' '}
                <strong className="text-slate-700">
                  {selectedClass.mainTeacher}
                </strong>{' '}
                • Local : {selectedClass.room}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-[#EAF5FF] px-4 py-2">
                <p className="text-[11px] font-medium text-slate-500 uppercase">
                  Effectif
                </p>
                <p className="text-base font-bold text-[#173B63]">
                  {classStudents.length} / {selectedClass.capacity}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-4 py-2">
                <p className="text-[11px] font-medium text-slate-500 uppercase">
                  Attendu
                </p>
                <p className="text-sm font-bold text-[#173B63]">
                  {formatFCFA(totalExpected)}
                </p>
              </div>
              <div className="rounded-lg bg-[#20A89A]/10 px-4 py-2">
                <p className="text-[11px] font-medium text-[#147A70] uppercase">
                  Encaissé
                </p>
                <p className="text-sm font-bold text-[#147A70]">
                  {formatFCFA(totalPaid)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-[#173B63]">
              Liste des élèves de la classe ({classStudents.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Matricule</th>
                  <th className="px-4 py-3">Élève</th>
                  <th className="px-4 py-3">Parent / Téléphone</th>
                  <th className="px-4 py-3 text-right">Attendu</th>
                  <th className="px-4 py-3 text-right">Payé</th>
                  <th className="px-4 py-3 text-right">Solde restant</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Fiche</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      Aucun élève inscrit dans cette classe pour {selectedAcademicYear}.
                    </td>
                  </tr>
                ) : (
                  classStudents.map((st) => {
                    const g = guardians.find((x) => x.id === st.guardianId);
                    const sum = financialSummaries[st.id];
                    return (
                      <tr key={st.id} className="hover:bg-[#EAF5FF]/40">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#173B63]">
                          {st.matricule}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#173B63]">
                          {st.firstName} {st.lastName}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {g?.fullName} • {g?.phone}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {sum ? formatFCFA(sum.totalExpected) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#20A89A]">
                          {sum ? formatFCFA(sum.totalPaid) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">
                          {sum ? formatFCFA(sum.remainingBalance) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {sum && <FinancialStatusBadge status={sum.status} />}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => navigateToStudent(st.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#173B63] hover:bg-[#EAF5FF]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ouvrir
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Cycles, Niveaux & Classes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organisation pédagogique de CI jusqu’en Terminale ({classes.length} classes).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
        >
          <Plus className="h-4 w-4" />
          Nouvelle classe
        </button>
      </div>

      {/* Filtre par cycle */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'Primaire', 'Collège', 'Lycée'] as const).map((c) => {
          const count =
            c === 'ALL'
              ? classes.length
              : classes.filter((cl) => cl.cycle === c).length;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCycleFilter(c)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                cycleFilter === c
                  ? 'bg-[#173B63] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {c === 'ALL' ? 'Tous les cycles' : c} ({count})
            </button>
          );
        })}
      </div>

      {/* Grille des classes */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredClasses.map((cls) => {
          const count = students.filter(
            (s) => s.classId === cls.id && s.academicYear === selectedAcademicYear
          ).length;
          const fillPct = Math.min(100, Math.round((count / cls.capacity) * 100));

          return (
            <div
              key={cls.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#4A9FE8]/60 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge
                      variant={
                        cls.cycle === 'Primaire'
                          ? 'sky'
                          : cls.cycle === 'Collège'
                            ? 'navy'
                            : 'turquoise'
                      }
                    >
                      {cls.cycle}
                    </Badge>
                    <h3 className="mt-2 text-lg font-bold text-[#173B63]">
                      {cls.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Niveau {cls.level} • {cls.room}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#EAF5FF] p-2 text-[#173B63]">
                    <BookOpen className="h-4.5 w-4.5" />
                  </div>
                </div>

                <p className="mt-3 truncate text-xs text-slate-600">
                  Titulaire : <span className="font-medium">{cls.mainTeacher}</span>
                </p>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <Users className="h-3.5 w-3.5 text-[#4A9FE8]" />
                      Effectif
                    </span>
                    <span className="font-bold text-[#173B63]">
                      {count} / {cls.capacity} places
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#4A9FE8]"
                      style={{ width: `${Math.max(4, fillPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedClassId(cls.id)}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-[#173B63] transition hover:bg-[#EAF5FF]"
              >
                <Eye className="h-3.5 w-3.5" />
                Voir les détails & élèves
              </button>
            </div>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Créer une nouvelle classe"
        subtitle={`Année académique ${selectedAcademicYear}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom de la classe *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex : 3ème B ou Terminale C"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cycle scolaire *
              </label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as SchoolCycle)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                <option value="Primaire">Primaire</option>
                <option value="Collège">Collège</option>
                <option value="Lycée">Lycée</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Niveau *
              </label>
              <input
                type="text"
                required
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="Ex : 3ème"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Capacité maximale
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Salle
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Ex : Bât. B — S6"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Professeur principal
              </label>
              <input
                type="text"
                value={mainTeacher}
                onChange={(e) => setMainTeacher(e.target.value)}
                placeholder="Ex : M. Félix Adandé"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
            >
              Créer la classe
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
