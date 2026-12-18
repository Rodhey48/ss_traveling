import React from 'react';
import { Loader2 } from 'lucide-react';

export const PageSuspenseLoader: React.FC = () => {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 select-none">
      <div className="relative flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-600 dark:border-t-emerald-400 animate-spin" />
        <Loader2 className="absolute h-4 w-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
      </div>
      <p className="text-xs font-medium text-muted-foreground animate-pulse tracking-wide">
        Memuat modul...
      </p>
    </div>
  );
};

export default PageSuspenseLoader;
