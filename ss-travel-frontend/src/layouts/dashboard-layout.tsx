import ApiLoadingBar from '@/components/shared/api-loading-bar';
import Header from '@/components/shared/header';
import PageSuspenseLoader from '@/components/shared/page-suspense-loader';
import Sidebar from '@/components/shared/sidebar';
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

export default function DashboardLayout() {
  return (
    <div className="relative h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-zinc-950 transition-colors duration-300">
      {/* Global API Call Progress Bar */}
      <ApiLoadingBar />

      {/* Background Ambient Glows (SiOlive Style) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-125 h-125 rounded-full bg-emerald-500/10 dark:bg-emerald-600/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 rounded-full bg-teal-500/10 dark:bg-teal-600/5 blur-[150px]" />
        <div className="absolute top-[40%] left-[30%] w-100 h-100 rounded-full bg-emerald-500/5 dark:bg-emerald-500/2 blur-[100px]" />
      </div>

      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto relative z-10 focus:outline-none">
            <Suspense fallback={<PageSuspenseLoader />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
