export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    content?: Buffer | string;
    path?: string;
  }>;
}

export interface SendMailResult {
  id?: string;
  success: boolean;
  error?: string;
  driver: 'resend' | 'log';
}

export interface PasswordResetEmailData {
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface PaymentConfirmationEmailData {
  customerName: string;
  invoiceNo: string;
  amount: number;
  paymentDate: string;
  serviceType: string;
  busName?: string;
  viewUrl?: string;
}
