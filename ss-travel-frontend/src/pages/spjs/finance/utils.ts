export const formatNumberWithDots = (val: string | number | undefined | null) => {
  if (val === null || val === undefined || val === '') return '';
  let strVal = String(val).trim();
  if (strVal === '0.00' || strVal === '0') return '0';

  if (typeof val === 'number') {
    strVal = String(Math.round(val));
  } else if (/^\d{4,}\.\d+$/.test(strVal)) {
    // Tangani format floating point/decimal unformatted dari database API (misal "2000000.00" atau "25000.50")
    strVal = String(Math.round(parseFloat(strVal)));
  }

  // Bersihkan semua non-digit (termasuk titik ribuan dari formatting sebelumnya)
  const clean = strVal.replace(/\D/g, '');
  if (!clean) return '';

  // Format ke integer Rupiah dipisah titik sesuai locale Indonesia
  return new Intl.NumberFormat('id-ID').format(Number(clean));
};

export const cleanDots = (val: string | number | undefined | null) => String(val || '').replace(/\./g, '').trim();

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

