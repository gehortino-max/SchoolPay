import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Receipt,
  Settings,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { NavSection } from '../../types/school';

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'students', label: 'Élèves', icon: Users },
  { id: 'classes', label: 'Classes', icon: BookOpen },
  { id: 'enrollments', label: 'Inscriptions', icon: UserCheck },
  { id: 'fees', label: 'Frais scolaires', icon: FileText },
  { id: 'payments', label: 'Paiements', icon: CreditCard },
  { id: 'receipts', label: 'Reçus', icon: Receipt },
  { id: 'arrears', label: 'Impayés', icon: AlertTriangle },
  { id: 'expenses', label: 'Dépenses', icon: Wallet },
  { id: 'reports', label: 'Rapports', icon: BarChart3 },
  { id: 'users', label: 'Utilisateurs', icon: GraduationCap },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const {
    activeSection,
    setActiveSection,
    setSelectedStudentId,
    setSelectedClassId,
    financialSummaries,
  } = useSchool();

  const overdueCount = Object.values(financialSummaries).filter(
    (s) => s.overdueAmount > 0
  ).length;

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    if (id !== 'students') setSelectedStudentId(null);
    if (id !== 'classes') setSelectedClassId(null);
    setMobileOpen(false);
  };

  const renderContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-[#173B63] text-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4A9FE8] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight text-white">
                ScolaManager
              </p>
              <p className="truncate text-[11px] text-sky-200/80">
                Gestion scolaire & finance
              </p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-sky-100 hover:bg-white/10"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden rounded-lg p-1.5 text-sky-200 transition hover:bg-white/10 hover:text-white lg:block"
            title={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const showOverdueBadge = item.id === 'arrears' && overdueCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#4A9FE8] text-white shadow-sm'
                  : 'text-sky-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    isActive ? 'text-white' : 'text-sky-200/80 group-hover:text-white'
                  }`}
                />
                {(!collapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>

              {showOverdueBadge && (!collapsed || isMobile) && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-red-500/90 text-white'
                  }`}
                >
                  {overdueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Prototype disclaimer footer */}
      <div className="border-t border-white/10 p-3">
        {!collapsed || isMobile ? (
          <div className="rounded-lg bg-white/8 px-3 py-2.5 text-[11px] leading-relaxed text-sky-100/80">
            <p className="font-semibold text-white">Prototype interactif</p>
            <p className="mt-0.5">
              Données fictives locales (Bénin / FCFA). Aucune sauvegarde serveur.
            </p>
          </div>
        ) : (
          <div
            className="flex justify-center py-1 text-[10px] font-semibold text-sky-200"
            title="Prototype interactif — données fictives locales"
          >
            DEMO
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 shadow-xl">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
