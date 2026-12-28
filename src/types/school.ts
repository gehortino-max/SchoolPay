export type NavSection =
  | 'dashboard'
  | 'students'
  | 'classes'
  | 'enrollments'
  | 'fees'
  | 'payments'
  | 'receipts'
  | 'arrears'
  | 'expenses'
  | 'reports'
  | 'users'
  | 'settings';

export type SchoolCycle = 'Primaire' | 'Collège' | 'Lycée';

export type Gender = 'M' | 'F';

export type EnrollmentStatus = 'Inscrit' | 'Réinscrit' | 'En attente' | 'Suspendu';

export type PaymentMethod =
  | 'Espèces'
  | 'MTN Mobile Money'
  | 'Moov Money'
  | 'Virement bancaire'
  | 'Chèque'
  | 'Autre';

export type FeeCategoryId =
  | 'inscription'
  | 'scolarite'
  | 'examen'
  | 'transport'
  | 'cantine'
  | 'autre';

export type ExpenseCategory =
  | 'Salaires'
  | 'Électricité'
  | 'Eau'
  | 'Loyer'
  | 'Fournitures scolaires'
  | 'Entretien'
  | 'Réparations'
  | 'Transport'
  | 'Équipement'
  | 'Taxes et charges administratives'
  | 'Autres dépenses';

export type UserRole =
  | 'Directeur'
  | 'Comptable'
  | 'Secrétaire'
  | 'Enseignant'
  | 'Administrateur technique';

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  cycle: SchoolCycle;
  capacity: number;
  room: string;
  mainTeacher: string;
  academicYear: string;
}

export interface Guardian {
  id: string;
  fullName: string;
  relationship: string;
  phone: string;
  email?: string;
  address: string;
  profession: string;
}

export interface Student {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate: string;
  birthPlace: string;
  classId: string;
  academicYear: string;
  guardianId: string;
  enrollmentStatus: EnrollmentStatus;
  enrollmentDate: string;
  usesTransport: boolean;
  usesCanteen: boolean;
  customDiscount?: number; // Exonération ou bourse partielle en FCFA
  customFeeNote?: string;
}

export interface EnrollmentRecord {
  id: string;
  studentId: string;
  academicYear: string;
  classId: string;
  type: 'Nouvelle inscription' | 'Réinscription';
  date: string;
  recordedBy: string;
  status: 'Validée' | 'En attente';
  notes?: string;
}

export interface FeeCategoryConfig {
  id: FeeCategoryId;
  label: string;
  description: string;
  enabled: boolean;
  optional: boolean;
}

export interface InstallmentRule {
  id: string;
  label: string;
  percentage: number;
  dueDate: string; // YYYY-MM-DD
}

export interface ClassFeeSchedule {
  id: string;
  academicYear: string;
  cycle: SchoolCycle;
  classId: string; // 'ALL_CYCLE' or specific classId
  inscriptionFee: number;
  tuitionFee: number;
  examFee: number;
  transportFee: number;
  canteenFee: number;
  otherFee: number;
  otherFeeLabel: string;
}

export interface StudentFeeOverride {
  id: string;
  studentId: string;
  academicYear: string;
  label: string;
  amount: number; // positive adds fee, negative reduces fee (scholarship/discount)
}

export interface PaymentAllocation {
  feeCategory: string;
  amount: number;
}

export interface Payment {
  id: string;
  receiptNumber: string;
  studentId: string;
  academicYear: string;
  amount: number;
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
  reference?: string;
  recordedBy: string;
  note?: string;
  familyGroupId?: string;
  allocations: PaymentAllocation[];
}

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  beneficiary: string;
  method: PaymentMethod;
  status: 'Payée' | 'À payer';
  recordedBy: string;
  academicYear: string;
}

export interface AppUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  status: 'Actif' | 'Inactif';
  lastActivity: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  type: 'warning' | 'danger' | 'info' | 'success';
  date: string;
  read: boolean;
  targetSection?: NavSection;
}

export interface SchoolSettings {
  schoolName: string;
  slogan: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  directorName: string;
  accountantName: string;
  currency: string;
  enabledPaymentMethods: PaymentMethod[];
  rolePermissions: Record<UserRole, string[]>;
}

export interface StudentInstallmentStatus {
  id: string;
  label: string;
  dueDate: string;
  expectedAmount: number;
  paidAmount: number;
  remainingAmount: number;
  isDue: boolean;
  isOverdue: boolean;
  overdueDays: number;
}

export type StudentFinancialStatus =
  | 'Soldé'
  | 'Avance'
  | 'À jour (partiel)'
  | 'En retard'
  | 'Impayé';

export interface StudentFinancialSummary {
  studentId: string;
  academicYear: string;
  inscriptionFee: number;
  tuitionFee: number;
  examFee: number;
  transportFee: number;
  canteenFee: number;
  otherFee: number;
  discount: number;
  overridesTotal: number;
  totalExpected: number;
  totalPaid: number;
  remainingBalance: number;
  advanceCredit: number;
  dueToDate: number;
  overdueAmount: number;
  notYetDueAmount: number;
  overdueDays: number;
  oldestOverdueDate: string | null;
  status: StudentFinancialStatus;
  installments: StudentInstallmentStatus[];
}
