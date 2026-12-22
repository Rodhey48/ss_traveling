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

export const formatCrewPaymentNotes = (notes?: string | null): string => {
  if (!notes) return '-';

  // 1. Bersihkan internal UUID tag seperti [DeclID: xxxxx]
  let cleaned = notes.replace(/\s*\[DeclID:\s*[^\]]+\]/gi, '').trim();

  // 2. Format label kargo jika masih berupa enum teknis backend
  cleaned = cleaned.replace(/CARGO_MOTORCYCLE/g, 'Paket Sepeda Motor');
  cleaned = cleaned.replace(/CARGO_BOX/g, 'Paket Kardus / Box');

  // 3. Bersihkan "Resi -" atau "- Resi -" jika nomor resi kosong / tanda strip
  cleaned = cleaned.replace(/\s*-\s*Resi\s*-\s*/gi, ' ');
  cleaned = cleaned.replace(/Resi\s*:\s*-\s*/gi, '');
  cleaned = cleaned.replace(/Resi\s*-\s*/gi, '');

  // 4. Jika ada nomor resi valid dengan awalan "- Resi ...", ubah ke format "• No. Resi: ..."
  cleaned = cleaned.replace(/\s*-\s*Resi\s+([^\s•]+)/gi, ' • No. Resi: $1');

  // 5. Bersihkan persentase desimal berlebih (misal "(40.00%)" -> "(40%)")
  cleaned = cleaned.replace(/\((\d+)\.00%\)/g, '($1%)');

  // 6. Standarkan awalan teks "Komisi kargo" -> "Komisi Kargo:" jika belum ada titik dua
  if (/^Komisi kargo\s+/i.test(cleaned) && !cleaned.includes('Komisi Kargo:')) {
    cleaned = cleaned.replace(/^Komisi kargo\s*/i, 'Komisi Kargo: ');
  }

  // 7. Bersihkan spasi ganda
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();

  return cleaned || '-';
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


