import React, { useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/ui/ToastContainer';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { ArrearsPage } from './pages/ArrearsPage';
import { ClassesPage } from './pages/ClassesPage';
import { DashboardPage } from './pages/DashboardPage';
import { EnrollmentsPage } from './pages/EnrollmentsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ReceiptsPage } from './pages/ReceiptsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SchoolFeesPage } from './pages/SchoolFeesPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { UsersPage } from './pages/UsersPage';

const AppShell: React.FC = () => {
  const { activeSection } = useSchool();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        return <StudentsPage />;
      case 'classes':
        return <ClassesPage />;
      case 'enrollments':
        return <EnrollmentsPage />;
      case 'fees':
        return <SchoolFeesPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'receipts':
        return <ReceiptsPage />;
      case 'arrears':
        return <ArrearsPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'users':
        return <UsersPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F3F7FB] text-slate-800">
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {renderSection()}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <SchoolProvider>
      <AppShell />
    </SchoolProvider>
  );
}

export default App;
