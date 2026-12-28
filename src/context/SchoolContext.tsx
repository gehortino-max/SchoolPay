import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_ACADEMIC_YEARS,
  INITIAL_CLASSES,
  INITIAL_ENROLLMENTS,
  INITIAL_EXPENSES,
  INITIAL_FEE_CATEGORIES,
  INITIAL_FEE_SCHEDULES,
  INITIAL_GUARDIANS,
  INITIAL_INSTALLMENT_RULES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_SETTINGS,
  INITIAL_STUDENT_OVERRIDES,
  INITIAL_STUDENTS,
  INITIAL_USERS,
} from '../data/mockData';
import type {
  AcademicYear,
  AppUser,
  ClassFeeSchedule,
  EnrollmentRecord,
  Expense,
  ExpenseCategory,
  FeeCategoryConfig,
  Guardian,
  InstallmentRule,
  NavSection,
  NotificationItem,
  Payment,
  PaymentAllocation,
  PaymentMethod,
  SchoolClass,
  SchoolSettings,
  Student,
  StudentFeeOverride,
  StudentFinancialSummary,
} from '../types/school';
import { computeStudentFinancialSummary, PROTOTYPE_REFERENCE_DATE } from '../utils/finance';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface SchoolContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedStudentId: string | null;
  setSelectedStudentId: (id: string | null) => void;
  selectedClassId: string | null;
  setSelectedClassId: (id: string | null) => void;
  selectedReceiptId: string | null;
  setSelectedReceiptId: (id: string | null) => void;
  preselectedPaymentStudentId: string | null;
  setPreselectedPaymentStudentId: (id: string | null) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  academicYears: AcademicYear[];
  selectedAcademicYear: string;
  setSelectedAcademicYear: (label: string) => void;
  activeAcademicYear: AcademicYear;
  setActiveAcademicYearById: (id: string) => void;

  classes: SchoolClass[];
  guardians: Guardian[];
  students: Student[];
  enrollments: EnrollmentRecord[];
  feeCategories: FeeCategoryConfig[];
  installmentRules: InstallmentRule[];
  feeSchedules: ClassFeeSchedule[];
  studentOverrides: StudentFeeOverride[];
  payments: Payment[];
  expenses: Expense[];
  users: AppUser[];
  notifications: NotificationItem[];
  settings: SchoolSettings;
  toasts: ToastMessage[];

  financialSummaries: Record<string, StudentFinancialSummary>;
  getStudentSummary: (studentId: string) => StudentFinancialSummary | undefined;

  navigateToStudent: (studentId: string) => void;
  navigateToClass: (classId: string) => void;
  navigateToPaymentForStudent: (studentId: string) => void;
  navigateToReceipt: (paymentId: string) => void;

  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  addStudentAndEnroll: (payload: {
    student: Omit<Student, 'id' | 'matricule' | 'guardianId'>;
    guardian: Omit<Guardian, 'id'> | { existingGuardianId: string };
    notes?: string;
  }) => Student;
  updateStudent: (studentId: string, patch: Partial<Student>, guardianPatch?: Partial<Guardian>) => void;
  reenrollStudent: (payload: {
    studentId: string;
    academicYear: string;
    classId: string;
    usesTransport: boolean;
    usesCanteen: boolean;
    notes?: string;
  }) => void;
  addClass: (newClass: Omit<SchoolClass, 'id'>) => void;

  registerPayment: (payload: {
    studentId: string;
    amount: number;
    date: string;
    method: PaymentMethod;
    reference?: string;
    note?: string;
    allocations: PaymentAllocation[];
  }) => Payment;

  registerFamilyPayment: (payload: {
    guardianId: string;
    date: string;
    method: PaymentMethod;
    reference?: string;
    note?: string;
    items: { studentId: string; amount: number; allocations: PaymentAllocation[] }[];
  }) => Payment[];

  updateFeeSchedule: (scheduleId: string, patch: Partial<ClassFeeSchedule>) => void;
  addStudentOverride: (override: Omit<StudentFeeOverride, 'id'>) => void;
  updateInstallmentRules: (rules: InstallmentRule[]) => void;
  toggleFeeCategory: (id: FeeCategoryConfig['id']) => void;

  addExpense: (expense: Omit<Expense, 'id' | 'academicYear'>) => void;
  toggleExpenseStatus: (expenseId: string) => void;

  addUser: (user: Omit<AppUser, 'id' | 'lastActivity'>) => void;
  updateUser: (userId: string, patch: Partial<AppUser>) => void;

  updateSettings: (patch: Partial<SchoolSettings>) => void;
  expenseCategories: ExpenseCategory[];
  addExpenseCategory: (category: ExpenseCategory) => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Salaires',
  'Électricité',
  'Eau',
  'Loyer',
  'Fournitures scolaires',
  'Entretien',
  'Réparations',
  'Transport',
  'Équipement',
  'Taxes et charges administratives',
  'Autres dépenses',
];

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [preselectedPaymentStudentId, setPreselectedPaymentStudentId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  const [academicYears, setAcademicYears] = useState<AcademicYear[]>(INITIAL_ACADEMIC_YEARS);
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2026–2027');
  const [classes, setClasses] = useState<SchoolClass[]>(INITIAL_CLASSES);
  const [guardians, setGuardians] = useState<Guardian[]>(INITIAL_GUARDIANS);
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>(INITIAL_ENROLLMENTS);
  const [feeCategories, setFeeCategories] = useState<FeeCategoryConfig[]>(INITIAL_FEE_CATEGORIES);
  const [installmentRules, setInstallmentRules] = useState<InstallmentRule[]>(INITIAL_INSTALLMENT_RULES);
  const [feeSchedules, setFeeSchedules] = useState<ClassFeeSchedule[]>(INITIAL_FEE_SCHEDULES);
  const [studentOverrides, setStudentOverrides] = useState<StudentFeeOverride[]>(INITIAL_STUDENT_OVERRIDES);
  const [payments, setPayments] = useState<Payment[]>(INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [users, setUsers] = useState<AppUser[]>(INITIAL_USERS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [settings, setSettings] = useState<SchoolSettings>(INITIAL_SETTINGS);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>(DEFAULT_EXPENSE_CATEGORIES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeAcademicYear = useMemo(
    () => academicYears.find((y) => y.isActive) ?? academicYears[academicYears.length - 1],
    [academicYears]
  );

  const financialSummaries = useMemo(() => {
    const map: Record<string, StudentFinancialSummary> = {};
    students.forEach((student) => {
      map[student.id] = computeStudentFinancialSummary({
        student,
        academicYear: selectedAcademicYear,
        classes,
        feeSchedules,
        installmentRules,
        studentOverrides,
        payments,
        referenceDate: PROTOTYPE_REFERENCE_DATE,
      });
    });
    return map;
  }, [students, selectedAcademicYear, classes, feeSchedules, installmentRules, studentOverrides, payments]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const navigateToStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveSection('students');
  };

  const navigateToClass = (classId: string) => {
    setSelectedClassId(classId);
    setActiveSection('classes');
  };

  const navigateToPaymentForStudent = (studentId: string) => {
    setPreselectedPaymentStudentId(studentId);
    setActiveSection('payments');
  };

  const navigateToReceipt = (paymentId: string) => {
    setSelectedReceiptId(paymentId);
    setActiveSection('receipts');
  };

  const setActiveAcademicYearById = (id: string) => {
    const target = academicYears.find((y) => y.id === id);
    if (!target) return;
    setAcademicYears((prev) => prev.map((y) => ({ ...y, isActive: y.id === id })));
    setSelectedAcademicYear(target.label);
    addToast({
      title: `Année académique active : ${target.label}`,
      description: 'Les indicateurs financiers ont été actualisés.',
      type: 'info',
    });
  };

  const addStudentAndEnroll: SchoolContextValue['addStudentAndEnroll'] = ({
    student,
    guardian,
    notes,
  }) => {
    let guardianId = '';
    if ('existingGuardianId' in guardian) {
      guardianId = guardian.existingGuardianId;
    } else {
      guardianId = `g-${Date.now()}`;
      setGuardians((prev) => [...prev, { ...guardian, id: guardianId }]);
    }

    const nextNum = String(students.length + 1).padStart(3, '0');
    const newStudent: Student = {
      ...student,
      id: `stu-${Date.now()}`,
      matricule: `SM-2026-${nextNum}`,
      guardianId,
    };

    setStudents((prev) => [newStudent, ...prev]);

    const newEnrollment: EnrollmentRecord = {
      id: `enr-${Date.now()}`,
      studentId: newStudent.id,
      academicYear: student.academicYear,
      classId: student.classId,
      type: 'Nouvelle inscription',
      date: student.enrollmentDate || PROTOTYPE_REFERENCE_DATE,
      recordedBy: settings.directorName,
      status: 'Validée',
      notes,
    };
    setEnrollments((prev) => [newEnrollment, ...prev]);

    addToast({
      title: 'Nouvel élève inscrit',
      description: `${newStudent.firstName} ${newStudent.lastName} (${newStudent.matricule}) ajouté avec succès.`,
      type: 'success',
    });

    return newStudent;
  };

  const updateStudent: SchoolContextValue['updateStudent'] = (
    studentId,
    patch,
    guardianPatch
  ) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, ...patch } : s))
    );
    if (guardianPatch) {
      const target = students.find((s) => s.id === studentId);
      if (target) {
        setGuardians((prev) =>
          prev.map((g) => (g.id === target.guardianId ? { ...g, ...guardianPatch } : g))
        );
      }
    }
    addToast({
      title: 'Fiche élève mise à jour',
      description: 'Les modifications ont été enregistrées dans le prototype.',
      type: 'success',
    });
  };

  const reenrollStudent: SchoolContextValue['reenrollStudent'] = ({
    studentId,
    academicYear,
    classId,
    usesTransport,
    usesCanteen,
    notes,
  }) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              academicYear,
              classId,
              usesTransport,
              usesCanteen,
              enrollmentStatus: 'Réinscrit',
              enrollmentDate: PROTOTYPE_REFERENCE_DATE,
            }
          : s
      )
    );
    const rec: EnrollmentRecord = {
      id: `enr-${Date.now()}`,
      studentId,
      academicYear,
      classId,
      type: 'Réinscription',
      date: PROTOTYPE_REFERENCE_DATE,
      recordedBy: 'Carine Houndji',
      status: 'Validée',
      notes,
    };
    setEnrollments((prev) => [rec, ...prev]);
    const st = students.find((s) => s.id === studentId);
    addToast({
      title: 'Réinscription validée',
      description: `${st ? `${st.firstName} ${st.lastName}` : 'Élève'} réinscrit(e) pour ${academicYear}.`,
      type: 'success',
    });
  };

  const addClass = (newClass: Omit<SchoolClass, 'id'>) => {
    const created: SchoolClass = {
      ...newClass,
      id: `cls-${Date.now()}`,
    };
    setClasses((prev) => [...prev, created]);
    addToast({
      title: 'Classe créée',
      description: `La classe ${created.name} (${created.cycle}) a été ajoutée.`,
      type: 'success',
    });
  };

  const registerPayment: SchoolContextValue['registerPayment'] = ({
    studentId,
    amount,
    date,
    method,
    reference,
    note,
    allocations,
  }) => {
    const nextIdx = String(payments.length + 1).padStart(4, '0');
    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      receiptNumber: `REC-2026-${nextIdx}`,
      studentId,
      academicYear: selectedAcademicYear,
      amount,
      date,
      method,
      reference,
      recordedBy: settings.accountantName,
      note,
      allocations,
    };
    setPayments((prev) => [newPayment, ...prev]);

    const st = students.find((s) => s.id === studentId);
    addToast({
      title: 'Paiement enregistré',
      description: `Reçu ${newPayment.receiptNumber} généré pour ${st ? `${st.firstName} ${st.lastName}` : 'l’élève'}.`,
      type: 'success',
    });

    return newPayment;
  };

  const registerFamilyPayment: SchoolContextValue['registerFamilyPayment'] = ({
    guardianId,
    date,
    method,
    reference,
    note,
    items,
  }) => {
    const familyGroupId = `FAM-${Date.now().toString().slice(-4)}`;
    const created: Payment[] = [];
    let counter = payments.length + 1;

    items.forEach((item) => {
      if (item.amount <= 0) return;
      const nextIdx = String(counter++).padStart(4, '0');
      created.push({
        id: `pay-${Date.now()}-${item.studentId}`,
        receiptNumber: `REC-2026-${nextIdx}`,
        studentId: item.studentId,
        academicYear: selectedAcademicYear,
        amount: item.amount,
        date,
        method,
        reference,
        recordedBy: settings.accountantName,
        note: note || `Paiement groupé famille (${familyGroupId})`,
        familyGroupId,
        allocations: item.allocations,
      });
    });

    if (created.length > 0) {
      setPayments((prev) => [...created, ...prev]);
      const g = guardians.find((x) => x.id === guardianId);
      addToast({
        title: `Paiement familial enregistré (${created.length} reçus)`,
        description: `Ventilation effectuée pour la famille ${g?.fullName ?? ''}.`,
        type: 'success',
      });
    }

    return created;
  };

  const updateFeeSchedule = (scheduleId: string, patch: Partial<ClassFeeSchedule>) => {
    setFeeSchedules((prev) =>
      prev.map((s) => (s.id === scheduleId ? { ...s, ...patch } : s))
    );
    addToast({
      title: 'Grille tarifaire mise à jour',
      description: 'Les montants attendus ont été recalculés automatiquement.',
      type: 'success',
    });
  };

  const addStudentOverride = (override: Omit<StudentFeeOverride, 'id'>) => {
    setStudentOverrides((prev) => [
      ...prev,
      { ...override, id: `ovr-${Date.now()}` },
    ]);
    addToast({
      title: 'Frais individuel appliqué',
      description: `${override.label} enregistré pour l’élève.`,
      type: 'success',
    });
  };

  const updateInstallmentRules = (rules: InstallmentRule[]) => {
    setInstallmentRules(rules);
    addToast({
      title: 'Échéancier des tranches modifié',
      description: 'Les montants exigibles et retards ont été recalculés.',
      type: 'success',
    });
  };

  const toggleFeeCategory = (id: FeeCategoryConfig['id']) => {
    setFeeCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, enabled: !cat.enabled } : cat))
    );
  };

  const addExpense = (expense: Omit<Expense, 'id' | 'academicYear'>) => {
    const newExpense: Expense = {
      ...expense,
      id: `exp-${Date.now()}`,
      academicYear: selectedAcademicYear,
    };
    setExpenses((prev) => [newExpense, ...prev]);
    addToast({
      title: 'Dépense enregistrée',
      description: `${expense.category} — ${expense.description}`,
      type: 'success',
    });
  };

  const toggleExpenseStatus = (expenseId: string) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === expenseId
          ? { ...e, status: e.status === 'Payée' ? 'À payer' : 'Payée' }
          : e
      )
    );
    addToast({
      title: 'Statut de dépense actualisé',
      type: 'info',
    });
  };

  const addUser = (user: Omit<AppUser, 'id' | 'lastActivity'>) => {
    const created: AppUser = {
      ...user,
      id: `usr-${Date.now()}`,
      lastActivity: 'Jamais connecté (nouveau compte)',
    };
    setUsers((prev) => [created, ...prev]);
    addToast({
      title: 'Utilisateur ajouté',
      description: `${created.name} (${created.role}) créé dans le prototype.`,
      type: 'success',
    });
  };

  const updateUser = (userId: string, patch: Partial<AppUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
    addToast({
      title: 'Compte utilisateur modifié',
      type: 'success',
    });
  };

  const updateSettings = (patch: Partial<SchoolSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    addToast({
      title: 'Paramètres sauvegardés',
      description: 'Configuration mise à jour pour la session de démonstration.',
      type: 'success',
    });
  };

  const addExpenseCategory = (category: ExpenseCategory) => {
    if (!expenseCategories.includes(category)) {
      setExpenseCategories((prev) => [...prev, category]);
    }
  };

  return (
    <SchoolContext.Provider
      value={{
        activeSection,
        setActiveSection,
        selectedStudentId,
        setSelectedStudentId,
        selectedClassId,
        setSelectedClassId,
        selectedReceiptId,
        setSelectedReceiptId,
        preselectedPaymentStudentId,
        setPreselectedPaymentStudentId,
        globalSearch,
        setGlobalSearch,
        academicYears,
        selectedAcademicYear,
        setSelectedAcademicYear,
        activeAcademicYear,
        setActiveAcademicYearById,
        classes,
        guardians,
        students,
        enrollments,
        feeCategories,
        installmentRules,
        feeSchedules,
        studentOverrides,
        payments,
        expenses,
        users,
        notifications,
        settings,
        toasts,
        financialSummaries,
        getStudentSummary: (id) => financialSummaries[id],
        navigateToStudent,
        navigateToClass,
        navigateToPaymentForStudent,
        navigateToReceipt,
        addToast,
        dismissToast,
        markNotificationRead,
        markAllNotificationsRead,
        addStudentAndEnroll,
        updateStudent,
        reenrollStudent,
        addClass,
        registerPayment,
        registerFamilyPayment,
        updateFeeSchedule,
        addStudentOverride,
        updateInstallmentRules,
        toggleFeeCategory,
        addExpense,
        toggleExpenseStatus,
        addUser,
        updateUser,
        updateSettings,
        expenseCategories,
        addExpenseCategory,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used within SchoolProvider');
  return ctx;
}
