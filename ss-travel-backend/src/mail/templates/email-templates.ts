import {
  PasswordResetEmailData,
  PaymentConfirmationEmailData,
} from '../interfaces/mail.interface';

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const baseStyles = `
  body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; line-height: 1.6; }
  .container { max-width: 580px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0; }
  .header { background: linear-gradient(135deg, #090d16 0%, #064e3b 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
  .header-logo { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; margin: 0; color: #10b981; }
  .header-subtitle { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8; margin-top: 4px; font-weight: 600; }
  .content { padding: 36px 32px; }
  .greeting { font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 16px; }
  .text { font-size: 14px; color: #475569; margin-bottom: 20px; }
  .btn-wrapper { text-align: center; margin: 32px 0; }
  .btn { display: inline-block; background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #ffffff !important; text-decoration: none; font-size: 14px; font-weight: 700; padding: 14px 32px; border-radius: 10px; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3); }
  .box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0; }
  .box-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
  .box-row:last-child { border-bottom: none; }
  .box-label { color: #64748b; }
  .box-value { font-weight: 600; color: #0f172a; }
  .box-value-highlight { font-weight: 800; color: #059669; font-size: 15px; }
  .badge-paid { display: inline-block; background-color: #d1fae5; color: #065f46; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 6px; }
  .warning-box { background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 6px; margin: 24px 0; font-size: 12px; color: #92400e; }
  .link-fallback { font-size: 11px; color: #94a3b8; word-break: break-all; margin-top: 24px; padding-top: 20px; border-top: 1px solid #f1f5f9; }
  .footer { background-color: #f8fafc; padding: 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  .footer p { margin: 4px 0; }
  .footer a { color: #059669; text-decoration: none; }
`;

export function generatePasswordResetTemplate(data: PasswordResetEmailData): {
  html: string;
  text: string;
} {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Atur Ulang Kata Sandi - PT SS Travelink Official</title>
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="header-logo">PT SS Travelink Official</h1>
      <div class="header-subtitle">Central ERP Management System</div>
    </div>
    
    <div class="content">
      <h2 class="greeting">Halo, ${data.name || 'Pengguna'}!</h2>
      <p class="text">
        Kami menerima permintaan untuk mengatur ulang kata sandi akun ERP Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:
      </p>

      <div class="btn-wrapper">
        <a href="${data.resetUrl}" class="btn" target="_blank">Atur Ulang Kata Sandi</a>
      </div>

      <div class="warning-box">
        ⏳ <strong>Penting:</strong> Tautan pengaturan ulang ini hanya berlaku selama <strong>${data.expiresInMinutes} menit</strong>. Jika sudah kedaluwarsa, Anda perlu mengajukan permintaan baru.
      </div>

      <p class="text" style="font-size: 12px; color: #64748b;">
        Jika Anda tidak merasa mengajukan permintaan ini, Anda dapat mengabaikan email ini dengan aman. Kata sandi lama Anda tidak akan berubah tanpa tautan ini.
      </p>

      <div class="link-fallback">
        Jika tombol di atas tidak dapat diklik, salin dan tempel tautan berikut ke browser Anda:<br>
        <a href="${data.resetUrl}" style="color: #059669;">${data.resetUrl}</a>
      </div>
    </div>

    <div class="footer">
      <p><strong>PT SS Travelink Official</strong></p>
      <p>Layanan Bus Wisata & AKAP (Tangerang – Yogyakarta)</p>
      <p>Jl. Pahlawan Gerbang No 08, Rempoa, Ciputat Timur, Tangerang Selatan</p>
      <p>Website: <a href="https://www.sstravelink.id">www.sstravelink.id</a> • Hotline: 0822-9994-3700</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const text = `
Halo, ${data.name || 'Pengguna'}!

Kami menerima permintaan untuk mengatur ulang kata sandi akun ERP PT SS Travelink Official Anda.
Buka tautan berikut di browser Anda untuk mengatur ulang kata sandi:

${data.resetUrl}

Tautan ini hanya berlaku selama ${data.expiresInMinutes} menit.
Jika Anda tidak merasa mengajukan permintaan ini, abaikan email ini.

Salam,
PT SS Travelink Official
Website: www.sstravelink.id
  `.trim();

  return { html, text };
}

export function generatePaymentConfirmationTemplate(
  data: PaymentConfirmationEmailData,
): { html: string; text: string } {
  const formattedAmount = formatRupiah(data.amount);

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Konfirmasi Pembayaran - PT SS Travelink Official</title>
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="header-logo">PT SS Travelink Official</h1>
      <div class="header-subtitle">Bukti Konfirmasi Pembayaran Resmi</div>
    </div>
    
    <div class="content">
      <h2 class="greeting">Kepada Yth. ${data.customerName || 'Pelanggan'}</h2>
      <p class="text">
        Terima kasih! Pembayaran untuk dokumen tagihan <strong>${data.invoiceNo}</strong> telah berhasil kami terima dan terverifikasi di sistem keuangan kami.
      </p>

      <div class="box">
        <table style="width: 100%; border-collapse: collapse;">
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #64748b; font-size: 13px;">Nomor Dokumen / Invoice</td>
            <td style="padding: 8px 0; font-weight: 700; text-align: right; font-size: 13px; font-family: monospace;">${data.invoiceNo}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #64748b; font-size: 13px;">Tanggal Pembayaran</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; font-size: 13px;">${data.paymentDate}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #64748b; font-size: 13px;">Layanan Transportasi</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; font-size: 13px;">${data.serviceType}</td>
          </tr>
          ${
            data.busName
              ? `
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #64748b; font-size: 13px;">Armada Bus</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; font-size: 13px;">${data.busName}</td>
          </tr>
          `
              : ''
          }
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #64748b; font-size: 13px;">Status Pembayaran</td>
            <td style="padding: 8px 0; text-align: right;">
              <span class="badge-paid">✓ LUNAS / TERVERIFIKASI</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">Total Nominal Pembayaran</td>
            <td style="padding: 12px 0 4px 0; font-weight: 800; color: #059669; text-align: right; font-size: 17px;">${formattedAmount}</td>
          </tr>
        </table>
      </div>

      ${
        data.viewUrl
          ? `
      <div class="btn-wrapper">
        <a href="${data.viewUrl}" class="btn" target="_blank">Lihat Rincian Faktur / Kuitansi</a>
      </div>
      `
          : ''
      }

      <p class="text" style="font-size: 12px; color: #64748b;">
        Email ini merupakan bukti konfirmasi sah dari sistem akuntansi PT SS Travelink Official. Simpan bukti ini untuk keperluan administrasi Anda.
      </p>
    </div>

    <div class="footer">
      <p><strong>PT SS Travelink Official</strong></p>
      <p>Layanan Bus Wisata & AKAP (Tangerang – Yogyakarta)</p>
      <p>Jl. Pahlawan Gerbang No 08, Rempoa, Ciputat Timur, Tangerang Selatan</p>
      <p>Website: <a href="https://www.sstravelink.id">www.sstravelink.id</a> • Hotline: 0822-9994-3700</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const text = `
Kepada Yth. ${data.customerName || 'Pelanggan'},

Terima kasih! Pembayaran untuk dokumen tagihan ${data.invoiceNo} telah berhasil kami terima dan terverifikasi.

Rincian Pembayaran:
- Nomor Invoice: ${data.invoiceNo}
- Tanggal Bayar: ${data.paymentDate}
- Layanan: ${data.serviceType}
${data.busName ? `- Armada Bus: ${data.busName}\n` : ''}- Status: LUNAS / TERVERIFIKASI
- Total Pembayaran: ${formattedAmount}

${data.viewUrl ? `Lihat Faktur: ${data.viewUrl}\n` : ''}
Email ini adalah bukti konfirmasi sah dari sistem akuntansi PT SS Travelink Official.

Salam,
PT SS Travelink Official
Website: www.sstravelink.id
  `.trim();

  return { html, text };
}
