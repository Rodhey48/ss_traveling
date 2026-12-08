export const formatNumberWithDots = (val: string | number) => {
  if (!val && val !== 0) return '';
  let strVal = String(val);
  // Tangani kasus format floating point/decimal dari database API (misal "2000000.00")
  if (typeof val === 'number') {
    strVal = String(Math.round(val));
  } else if (/^\d+\.\d+$/.test(strVal)) {
    strVal = String(Math.round(parseFloat(strVal)));
  }
  const clean = strVal.replace(/\D/g, '');
  if (!clean) return '';
  return new Intl.NumberFormat('id-ID').format(Number(clean));
};

export const cleanDots = (val: string) => String(val || '').replace(/\./g, '');

export const formatRupiah = (val: string | number | undefined | null) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
};

export const formatIndonesianDate = (dateStr?: string | Date | null) => {
  if (!dateStr) return '-';
  try {
    if (typeof dateStr === 'string' && dateStr.includes('-')) {
      const parts = dateStr.split('T')[0].split('-');
      if (parts.length === 3) {
        const y = Number(parts[0]);
        const m = Number(parts[1]) - 1;
        const d = Number(parts[2]);
        const dt = new Date(y, m, d);
        return dt.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      }
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
  } catch {
    return String(dateStr);
  }
};

