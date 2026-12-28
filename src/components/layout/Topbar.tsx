import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  Calendar,
  CheckCheck,
  Menu,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const {
    settings,
    academicYears,
    selectedAcademicYear,
    setSelectedAcademicYear,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveSection,
    students,
    classes,
    payments,
    navigateToStudent,
    navigateToReceipt,
  } = useSchool();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const quickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { students: [], receipts: [] };
    const matchedStudents = students
      .filter(
        (s) =>
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
          s.matricule.toLowerCase().includes(q)
      )
      .slice(0, 5);
    const matchedReceipts = payments
      .filter((p) => p.receiptNumber.toLowerCase().includes(q))
      .slice(0, 3);
    return { students: matchedStudents, receipts: matchedReceipts };
  }, [searchQuery, students, payments]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: mobile button + School name + Active Academic Year */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-bold text-[#173B63] sm:text-base">
                {settings.schoolName}
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-[#4A9FE8]/35 bg-[#EAF5FF] px-2.5 py-0.5 text-xs font-semibold text-[#173B63] sm:inline-flex">
                <Calendar className="h-3.5 w-3.5 text-[#4A9FE8]" />
                Année active : {selectedAcademicYear}
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 md:block">
              {settings.city}, {settings.country} • Gestion administrative et financière
            </p>
          </div>
        </div>

        {/* Center/Right: Quick search + Academic year selector + Notifications + User */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick search */}
          <div ref={searchRef} className="relative hidden md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher élève, matricule, reçu..."
                className="w-60 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-700 placeholder-slate-400 transition focus:border-[#4A9FE8] focus:bg-white focus:outline-none lg:w-72"
              />
            </div>

            {searchFocused &&
              searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  {quickResults.students.length === 0 &&
                  quickResults.receipts.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      Aucun résultat pour « {searchQuery} »
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {quickResults.students.map((st) => {
                        const cls = classes.find((c) => c.id === st.classId);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              navigateToStudent(st.id);
                              setSearchFocused(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#EAF5FF]"
                          >
                            <div>
                              <p className="font-medium text-[#173B63]">
                                {st.firstName} {st.lastName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {st.matricule} • {cls?.name ?? '—'}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-[#4A9FE8]">
                              Fiche
                            </span>
                          </button>
                        );
                      })}
                      {quickResults.receipts.map((rec) => (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => {
                            navigateToReceipt(rec.id);
                            setSearchFocused(false);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#EAF5FF]"
                        >
                          <div>
                            <p className="font-medium text-[#173B63]">
                              {rec.receiptNumber}
                            </p>
                            <p className="text-xs text-slate-500">{rec.method}</p>
                          </div>
                          <span className="text-xs font-medium text-[#20A89A]">
                            Reçu
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>

          {/* Academic Year quick indicator/switcher */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#173B63] sm:hidden" />
            <select
              aria-label="Année académique"
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#173B63] focus:outline-none sm:text-sm"
            >
              {academicYears.map((yr) => (
                <option key={yr.id} value={yr.label}>
                  {yr.label} {yr.isActive ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-[#173B63]"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <span className="text-sm font-semibold text-[#173B63]">
                    Notifications ({unreadCount} non lues)
                  </span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4A9FE8] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tout marquer lu
                  </button>
                </div>
                <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.targetSection) setActiveSection(n.targetSection);
                        setNotifOpen(false);
                      }}
                      className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-slate-50 ${
                        !n.read ? 'bg-[#EAF5FF]/50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#173B63]">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-slate-400">{n.date}</span>
                      </div>
                      <p className="text-xs text-slate-600">{n.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 border-l border-slate-200 pl-2 sm:pl-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#173B63] text-white">
              <User className="h-4.5 w-4.5" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-[#173B63]">Koffi Mensah</p>
              <p className="flex items-center gap-1 text-[11px] font-medium text-[#20A89A]">
                <ShieldCheck className="h-3 w-3" />
                Administrateur
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
