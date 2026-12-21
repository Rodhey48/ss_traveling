import { Badge } from '@/components/ui/badge';

export const formatRupiah = (val: number | string | undefined | null) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
};

export const renderCategoryBadge = (category: string) => {
  if (category === 'TRIP_INCENTIVE') {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-mono border-purple-400 text-purple-700 dark:text-purple-300 bg-purple-50/60 dark:bg-purple-950/20 font-semibold"
      >
        ⚡ Premi Ritase (53102)
      </Badge>
    );
  }
  if (category === 'PERPAL_ALLOWANCE') {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-mono border-indigo-400 text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/20 font-semibold"
      >
        🚌 Uang Perpal (52106)
      </Badge>
    );
  }
  if (category === 'HOTEL_ALLOWANCE') {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-mono border-teal-400 text-teal-700 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/20 font-semibold"
      >
        🏨 Uang Hotel Kru (52106)
      </Badge>
    );
  }
  if (category === 'CARGO_COMMISSION') {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-mono border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-950/20 font-semibold"
      >
        📦 Komisi Kargo (53104)
      </Badge>
    );
  }
  if (category === 'FULL_SEAT_BONUS') {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-mono border-emerald-400 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20 font-bold"
      >
        🎯 Bonus Full Seat (53103)
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] font-mono">
      🍽️ Uang Makan (53101)
    </Badge>
  );
};
