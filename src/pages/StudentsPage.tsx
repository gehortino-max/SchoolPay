import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  Edit3,
  Eye,
  Phone,
  Plus,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FinancialStatusBadge } from '../components/ui/StatusBadgeHelpers';
import { useSchool } from '../context/SchoolContext';
import type { EnrollmentStatus, Gender, Student } from '../types/school';
import { formatDateFR, formatFCFA, PROTOTYPE_REFERENCE_DATE } from '../utils/finance';

export const StudentsPage: React.FC = () => {
  const {
    students,
    classes,
    guardians,
    enrollments,
    payments,
    financialSummaries,
    selectedAcademicYear,
    selectedStudentId,
    setSelectedStudentId,
    addStudentAndEnroll,
    updateStudent,
    navigateToPaymentForStudent,
    navigateToReceipt,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');

  const [addOpen, setAddOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);

  // Formulaire Ajout Élève
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formGender, setFormGender] = useState<Gender>('F');
  const [formBirthDate, setFormBirthDate] = useState('2015-05-15');
  const [formBirthPlace, setFormBirthPlace] = useState('Cotonou');
  const [formClassId, setFormClassId] = useState(classes[0]?.id ?? '');
  const [formTransport, setFormTransport] = useState(false);
  const [formCanteen, setFormCanteen] = useState(false);
  const [formGuardianName, setFormGuardianName] = useState('');
  const [formGuardianRel, setFormGuardianRel] = useState('Père');
  const [formGuardianPhone, setFormGuardianPhone] = useState('+229 01 ');
  const [formGuardianAddress, setFormGuardianAddress] = useState('Cotonou');
  const [formError, setFormError] = useState('');

  // Formulaire Édition Élève
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editClassId, setEditClassId] = useState('');
  const [editStatus, setEditStatus] = useState<EnrollmentStatus>('Inscrit');
  const [editTransport, setEditTransport] = useState(false);
  const [editCanteen, setEditCanteen] = useState(false);
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editGuardianName, setEditGuardianName] = useState('');

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      if (st.academicYear !== selectedAcademicYear) return false;
      const guardian = guardians.find((g) => g.id === st.guardianId);
      const cls = classes.find((c) => c.id === st.classId);
      const matchesQ =
        !q ||
        `${st.firstName} ${st.lastName}`.toLowerCase().includes(q) ||
        st.matricule.toLowerCase().includes(q) ||
        (guardian?.fullName.toLowerCase().includes(q) ?? false) ||
        (guardian?.phone.toLowerCase().includes(q) ?? false) ||
        (cls?.name.toLowerCase().includes(q) ?? false);

      const matchesClass = classFilter === 'ALL' || st.classId === classFilter;
      const matchesStatus =
        statusFilter === 'ALL' || st.enrollmentStatus === statusFilter;
      const matchesGender = genderFilter === 'ALL' || st.gender === genderFilter;

      return matchesQ && matchesClass && matchesStatus && matchesGender;
    });
  }, [
    students,
    guardians,
    classes,
    selectedAcademicYear,
    search,
    classFilter,
    statusFilter,
    genderFilter,
  ]);

  const openEditModal = (st: Student) => {
    const g = guardians.find((x) => x.id === st.guardianId);
    setEditStudent(st);
    setEditFirstName(st.firstName);
    setEditLastName(st.lastName);
    setEditClassId(st.classId);
    setEditStatus(st.enrollmentStatus);
    setEditTransport(st.usesTransport);
    setEditCanteen(st.usesCanteen);
    setEditGuardianName(g?.fullName ?? '');
    setEditGuardianPhone(g?.phone ?? '');
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formFirstName.trim() ||
      !formLastName.trim() ||
      !formClassId ||
      !formGuardianName.trim() ||
      !formGuardianPhone.trim()
    ) {
      setFormError('Veuillez renseigner tous les champs obligatoires (*).');
      return;
    }
    setFormError('');
    addStudentAndEnroll({
      student: {
        firstName: formFirstName.trim(),
        lastName: formLastName.trim(),
        gender: formGender,
        birthDate: formBirthDate,
        birthPlace: formBirthPlace.trim() || 'Cotonou',
        classId: formClassId,
        academicYear: selectedAcademicYear,
        enrollmentStatus: 'Inscrit',
        enrollmentDate: PROTOTYPE_REFERENCE_DATE,
        usesTransport: formTransport,
        usesCanteen: formCanteen,
      },
      guardian: {
        fullName: formGuardianName.trim(),
        relationship: formGuardianRel,
        phone: formGuardianPhone.trim(),
        address: formGuardianAddress.trim() || 'Cotonou',
        profession: 'Parent d’élève',
      },
    });
    setAddOpen(false);
    setFormFirstName('');
    setFormLastName('');
    setFormGuardianName('');
    setFormGuardianPhone('+229 01 ');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent || !editFirstName.trim() || !editLastName.trim()) return;
    updateStudent(
      editStudent.id,
      {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        classId: editClassId,
        enrollmentStatus: editStatus,
        usesTransport: editTransport,
        usesCanteen: editCanteen,
      },
      {
        fullName: editGuardianName.trim(),
        phone: editGuardianPhone.trim(),
      }
    );
    setEditStudent(null);
  };

  // VUE DÉTAILLÉE DE L'ÉLÈVE
  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  if (selectedStudent) {
    const guardian = guardians.find((g) => g.id === selectedStudent.guardianId);
    const currentClass = classes.find((c) => c.id === selectedStudent.classId);
    const summary = financialSummaries[selectedStudent.id];
    const studentEnrollments = enrollments.filter(
      (en) => en.studentId === selectedStudent.id
    );
    const studentPayments = payments
      .filter((p) => p.studentId === selectedStudent.id)
      .sort((a, b) => b.date.localeCompare(a.date));

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedStudentId(null)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#173B63] shadow-sm hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la liste des élèves
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openEditModal(selectedStudent)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#173B63] shadow-sm hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              Modifier la fiche
            </button>
            <button
              type="button"
              onClick={() => navigateToPaymentForStudent(selectedStudent.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
            >
              <CreditCard className="h-4 w-4" />
              Enregistrer un paiement
            </button>
          </div>
        </div>

        {/* En-tête fiche élève */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#173B63] text-lg font-bold text-white">
                {selectedStudent.firstName[0]}
                {selectedStudent.lastName[0]}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-[#173B63]">
                    {selectedStudent.firstName} {selectedStudent.lastName}
                  </h1>
                  <Badge variant="sky">{selectedStudent.matricule}</Badge>
                  {summary && <FinancialStatusBadge status={summary.status} />}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Classe actuelle :{' '}
                  <strong className="text-[#173B63]">
                    {currentClass?.name ?? '—'}
                  </strong>{' '}
                  ({currentClass?.cycle}) • Année : {selectedStudent.academicYear}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant={selectedStudent.enrollmentStatus === 'Réinscrit' ? 'turquoise' : 'navy'}>
                <UserCheck className="h-3.5 w-3.5" />
                {selectedStudent.enrollmentStatus}
              </Badge>
              {selectedStudent.usesTransport && <Badge variant="sky">Transport scolaire</Badge>}
              {selectedStudent.usesCanteen && <Badge variant="sky">Cantine</Badge>}
            </div>
          </div>
        </div>

        {/* Informations personnelles + Parent + Historique inscriptions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-bold tracking-wide text-[#173B63] uppercase">
              Informations personnelles
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Sexe</dt>
                <dd className="font-medium text-slate-800">
                  {selectedStudent.gender === 'M' ? 'Masculin' : 'Féminin'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date de naissance</dt>
                <dd className="font-medium text-slate-800">
                  {formatDateFR(selectedStudent.birthDate)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Lieu de naissance</dt>
                <dd className="font-medium text-slate-800">
                  {selectedStudent.birthPlace}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date d’inscription</dt>
                <dd className="font-medium text-slate-800">
                  {formatDateFR(selectedStudent.enrollmentDate)}
                </dd>
              </div>
              {selectedStudent.customFeeNote && (
                <div className="rounded-lg bg-[#EAF5FF] p-2.5 text-xs text-[#173B63]">
                  <strong>Note :</strong> {selectedStudent.customFeeNote}
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-bold tracking-wide text-[#173B63] uppercase">
              Parent / Tuteur légal
            </h2>
            {guardian ? (
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Nom complet</dt>
                  <dd className="font-semibold text-[#173B63]">
                    {guardian.fullName}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Lien</dt>
                  <dd className="font-medium text-slate-800">
                    {guardian.relationship}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Téléphone</dt>
                  <dd className="inline-flex items-center gap-1 font-semibold text-[#173B63]">
                    <Phone className="h-3.5 w-3.5 text-[#4A9FE8]" />
                    {guardian.phone}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Profession</dt>
                  <dd className="font-medium text-slate-800">
                    {guardian.profession}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Adresse</dt>
                  <dd className="text-right font-medium text-slate-800">
                    {guardian.address}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-500">Aucun tuteur renseigné.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-bold tracking-wide text-[#173B63] uppercase">
              Historique des inscriptions
            </h2>
            {studentEnrollments.length === 0 ? (
              <p className="text-sm text-slate-500">
                Inscription initiale enregistrée le{' '}
                {formatDateFR(selectedStudent.enrollmentDate)}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {studentEnrollments.map((en) => {
                  const enClass = classes.find((c) => c.id === en.classId);
                  return (
                    <div
                      key={en.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#173B63]">
                          {en.academicYear} — {enClass?.name ?? '—'}
                        </span>
                        <Badge
                          variant={
                            en.type === 'Réinscription' ? 'turquoise' : 'sky'
                          }
                        >
                          {en.type}
                        </Badge>
                      </div>
                      <p className="mt-1 text-slate-500">
                        Validée le {formatDateFR(en.date)} par {en.recordedBy}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Situation financière et Échéancier */}
        {summary && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-[#173B63]">
                Situation financière ({selectedAcademicYear})
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500 uppercase">
                    Total attendu
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#173B63]">
                    {formatFCFA(summary.totalExpected)}
                  </p>
                </div>
                <div className="rounded-lg bg-[#20A89A]/10 p-3">
                  <p className="text-[11px] font-medium text-[#147A70] uppercase">
                    Déjà payé
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#147A70]">
                    {formatFCFA(summary.totalPaid)}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F2B84B]/15 p-3">
                  <p className="text-[11px] font-medium text-[#9A6708] uppercase">
                    Solde restant
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#9A6708]">
                    {formatFCFA(summary.remainingBalance)}
                  </p>
                </div>
                <div className="rounded-lg bg-red-50 p-3">
                  <p className="text-[11px] font-medium text-red-700 uppercase">
                    Impayé échu
                  </p>
                  <p className="mt-1 text-sm font-bold text-red-700">
                    {formatFCFA(summary.overdueAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Inscription</span>
                  <span className="font-medium">{formatFCFA(summary.inscriptionFee)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Scolarité annuelle</span>
                  <span className="font-medium">{formatFCFA(summary.tuitionFee)}</span>
                </div>
                {summary.examFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Frais d’examen</span>
                    <span className="font-medium">{formatFCFA(summary.examFee)}</span>
                  </div>
                )}
                {summary.transportFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Transport scolaire</span>
                    <span className="font-medium">{formatFCFA(summary.transportFee)}</span>
                  </div>
                )}
                {summary.canteenFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Cantine scolaire</span>
                    <span className="font-medium">{formatFCFA(summary.canteenFee)}</span>
                  </div>
                )}
                {summary.otherFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Autres frais</span>
                    <span className="font-medium">{formatFCFA(summary.otherFee)}</span>
                  </div>
                )}
                {summary.discount > 0 && (
                  <div className="flex justify-between text-[#20A89A]">
                    <span>Réduction / Bourse</span>
                    <span className="font-semibold">-{formatFCFA(summary.discount)}</span>
                  </div>
                )}
                {summary.advanceCredit > 0 && (
                  <div className="flex justify-between text-[#4A9FE8]">
                    <span>Crédit d’avance disponible</span>
                    <span className="font-semibold">{formatFCFA(summary.advanceCredit)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-[#173B63]">
                Échéancier & Tranches
              </h2>
              <div className="space-y-3">
                {summary.installments.map((inst) => (
                  <div
                    key={inst.id}
                    className="rounded-lg border border-slate-200 p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#173B63]">
                        {inst.label}
                      </span>
                      {inst.remainingAmount === 0 ? (
                        <Badge variant="turquoise">Réglée</Badge>
                      ) : inst.isOverdue ? (
                        <Badge variant="red">
                          En retard ({inst.overdueDays} j)
                        </Badge>
                      ) : (
                        <Badge variant="sky">À échoir</Badge>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between text-xs text-slate-500">
                      <span>Échéance : {formatDateFR(inst.dueDate)}</span>
                      <span>
                        Payé :{' '}
                        <strong className="text-slate-700">
                          {formatFCFA(inst.paidAmount)}
                        </strong>{' '}
                        / {formatFCFA(inst.expectedAmount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Historique des paiements */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-[#173B63]">
            Historique des paiements ({studentPayments.length})
          </h2>
          {studentPayments.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucun paiement enregistré pour cet élève pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 pr-4">N° Reçu</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Mode de paiement</th>
                    <th className="py-2.5 pr-4">Affectation</th>
                    <th className="py-2.5 pr-4 text-right">Montant</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-semibold text-[#173B63]">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {formatDateFR(p.date)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="sky">{p.method}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {p.allocations.map((a) => a.feeCategory).join(', ')}
                      </td>
                      <td className="py-3 pr-4 text-right font-bold text-[#20A89A]">
                        {formatFCFA(p.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigateToReceipt(p.id)}
                          className="text-xs font-semibold text-[#4A9FE8] hover:underline"
                        >
                          Voir le reçu
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // VUE LISTE DES ÉLÈVES
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Gestion des élèves
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {filteredStudents.length} élève(s) affiché(s) pour l’année{' '}
            {selectedAcademicYear}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#388cd4]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un élève
        </button>
      </div>

      {/* Barre de recherche & filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, matricule, téléphone..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-[#4A9FE8] focus:outline-none"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4A9FE8] focus:outline-none"
        >
          <option value="ALL">Toutes les classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.cycle})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4A9FE8] focus:outline-none"
        >
          <option value="ALL">Tous les statuts d’inscription</option>
          <option value="Inscrit">Inscrit</option>
          <option value="Réinscrit">Réinscrit</option>
          <option value="En attente">En attente</option>
          <option value="Suspendu">Suspendu</option>
        </select>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4A9FE8] focus:outline-none"
        >
          <option value="ALL">Tous les genres</option>
          <option value="M">Masculin (M)</option>
          <option value="F">Féminin (F)</option>
        </select>
      </div>

      {/* Tableau des élèves */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">ID Élève</th>
                <th className="px-4 py-3.5">Nom complet</th>
                <th className="px-4 py-3.5">Sexe</th>
                <th className="px-4 py-3.5">Classe</th>
                <th className="px-4 py-3.5">Année</th>
                <th className="px-4 py-3.5">Téléphone parent</th>
                <th className="px-4 py-3.5">Statut inscription</th>
                <th className="px-4 py-3.5">Situation financière</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Aucun élève ne correspond aux critères sélectionnés.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const cls = classes.find((c) => c.id === st.classId);
                  const guardian = guardians.find((g) => g.id === st.guardianId);
                  const summary = financialSummaries[st.id];

                  return (
                    <tr
                      key={st.id}
                      className="transition hover:bg-[#EAF5FF]/40"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#173B63]">
                        {st.matricule}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedStudentId(st.id)}
                          className="font-semibold text-[#173B63] hover:text-[#4A9FE8] hover:underline"
                        >
                          {st.firstName} {st.lastName}
                        </button>
                        <p className="text-xs text-slate-500">
                          {guardian?.fullName ?? '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{st.gender}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {cls?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {st.academicYear}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {guardian?.phone ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            st.enrollmentStatus === 'Réinscrit'
                              ? 'turquoise'
                              : st.enrollmentStatus === 'Inscrit'
                                ? 'sky'
                                : 'amber'
                          }
                        >
                          {st.enrollmentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {summary && <FinancialStatusBadge status={summary.status} />}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentId(st.id)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-[#EAF5FF] hover:text-[#173B63]"
                            title="Voir la fiche détaillée"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(st)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#173B63]"
                            title="Modifier l’élève"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ajouter un élève */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Ajouter un nouvel élève"
        subtitle={`Inscription rapide pour l'année académique ${selectedAcademicYear}`}
      >
        <form onSubmit={handleCreateStudent} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prénom *
              </label>
              <input
                type="text"
                required
                value={formFirstName}
                onChange={(e) => setFormFirstName(e.target.value)}
                placeholder="Ex : Éric"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom *
              </label>
              <input
                type="text"
                required
                value={formLastName}
                onChange={(e) => setFormLastName(e.target.value)}
                placeholder="Ex : Hounkponou"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sexe *
              </label>
              <select
                value={formGender}
                onChange={(e) => setFormGender(e.target.value as Gender)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                <option value="F">Féminin (F)</option>
                <option value="M">Masculin (M)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Classe *
              </label>
              <select
                value={formClassId}
                onChange={(e) => setFormClassId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.cycle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date de naissance
              </label>
              <input
                type="date"
                value={formBirthDate}
                onChange={(e) => setFormBirthDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Lieu de naissance
              </label>
              <input
                type="text"
                value={formBirthPlace}
                onChange={(e) => setFormBirthPlace(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="mb-3 text-xs font-bold tracking-wide text-[#173B63] uppercase">
              Parent / Tuteur légal
            </h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nom complet du parent/tuteur *
                </label>
                <input
                  type="text"
                  required
                  value={formGuardianName}
                  onChange={(e) => setFormGuardianName(e.target.value)}
                  placeholder="Ex : M. Patrice Hounkponou"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Téléphone *
                </label>
                <input
                  type="text"
                  required
                  value={formGuardianPhone}
                  onChange={(e) => setFormGuardianPhone(e.target.value)}
                  placeholder="+229 01 97 XX XX XX"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lien de parenté
                </label>
                <select
                  value={formGuardianRel}
                  onChange={(e) => setFormGuardianRel(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                >
                  <option value="Père">Père</option>
                  <option value="Mère">Mère</option>
                  <option value="Tuteur">Tuteur</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Adresse
                </label>
                <input
                  type="text"
                  value={formGuardianAddress}
                  onChange={(e) => setFormGuardianAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-lg bg-[#EAF5FF]/60 p-3">
            <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
              <input
                type="checkbox"
                checked={formTransport}
                onChange={(e) => setFormTransport(e.target.checked)}
                className="rounded border-slate-300 text-[#4A9FE8]"
              />
              Souscrire au transport scolaire
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
              <input
                type="checkbox"
                checked={formCanteen}
                onChange={(e) => setFormCanteen(e.target.checked)}
                className="rounded border-slate-300 text-[#4A9FE8]"
              />
              Souscrire à la cantine
            </label>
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
              Enregistrer l’élève
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Modifier un élève */}
      <Modal
        open={Boolean(editStudent)}
        onClose={() => setEditStudent(null)}
        title="Modifier la fiche élève"
        subtitle={editStudent ? `${editStudent.matricule} — ${editStudent.firstName} ${editStudent.lastName}` : ''}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prénom *
              </label>
              <input
                type="text"
                required
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom *
              </label>
              <input
                type="text"
                required
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Classe
              </label>
              <select
                value={editClassId}
                onChange={(e) => setEditClassId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.cycle})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Statut d’inscription
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as EnrollmentStatus)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              >
                <option value="Inscrit">Inscrit</option>
                <option value="Réinscrit">Réinscrit</option>
                <option value="En attente">En attente</option>
                <option value="Suspendu">Suspendu</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom du parent/tuteur
              </label>
              <input
                type="text"
                value={editGuardianName}
                onChange={(e) => setEditGuardianName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Téléphone parent/tuteur
              </label>
              <input
                type="text"
                value={editGuardianPhone}
                onChange={(e) => setEditGuardianPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#4A9FE8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-lg bg-[#EAF5FF]/60 p-3">
            <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
              <input
                type="checkbox"
                checked={editTransport}
                onChange={(e) => setEditTransport(e.target.checked)}
              />
              Transport scolaire
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-[#173B63]">
              <input
                type="checkbox"
                checked={editCanteen}
                onChange={(e) => setEditCanteen(e.target.checked)}
              />
              Cantine scolaire
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditStudent(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
            >
              Enregistrer les modifications
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
