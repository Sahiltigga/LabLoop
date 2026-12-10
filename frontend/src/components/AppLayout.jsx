import React, { createContext, useContext, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import TopNavbar from './TopNavbar';
import PageTransition from './PageTransition';

const AppShellContext = createContext(false);

/**
 * Persistent authenticated application shell with sticky TopNavbar
 * and route-transitioned Outlet content. Keeps navigation mounted
 * across route transitions so active tab indicators animate smoothly.
 */
export const AppShell = () => {
  return (
    <AppShellContext.Provider value={true}>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-900 labloop-theme-surface">
        <TopNavbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </AppShellContext.Provider>
  );
};

/**
 * Page-level layout wrapper.
 * When rendered inside AppShell (standard routed pages), sets document title
 * and passes children through without remounting the TopNavbar.
 * When rendered standalone, provides the full TopNavbar + main container.
 */
export const AppLayout = ({ children, pageTitle = 'Dashboard' }) => {
  const isInsideShell = useContext(AppShellContext);

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | LabLoop` : 'LabLoop';
  }, [pageTitle]);

  if (isInsideShell) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-900 labloop-theme-surface">
      <TopNavbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  );
};

export default AppLayout;
