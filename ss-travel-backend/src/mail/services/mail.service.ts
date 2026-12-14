import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import {
  PasswordResetEmailData,
  PaymentConfirmationEmailData,
  SendMailOptions,
  SendMailResult,
} from '../interfaces/mail.interface';
import {
  generatePasswordResetTemplate,
  generatePaymentConfirmationTemplate,
} from '../templates/email-templates';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private resend?: Resend;
  private driver: 'resend' | 'log' = 'resend';
  private defaultFrom!: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.driver =
      (this.configService.get<string>('MAIL_DRIVER')?.toLowerCase() as
        | 'resend'
        | 'log') || 'resend';

    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    this.defaultFrom =
      this.configService.get<string>('MAIL_FROM') ||
      'PT SS Travelink Official <onboarding@resend.dev>';

    if (this.driver === 'resend') {
      if (apiKey && apiKey.trim().length > 0) {
        this.resend = new Resend(apiKey);
        this.logger.log('MailService berhasil diinisialisasi dengan provider Resend.');
      } else {
        this.logger.warn(
          'RESEND_API_KEY belum dikonfigurasi. MailService beralih otomatis ke driver simulasi log (aman untuk development).',
        );
        this.driver = 'log';
      }
    } else {
      this.logger.log('MailService berjalan dalam driver simulasi Log.');
    }
  }

  /**
   * Mengirim email umum
   */
  async sendMail(options: SendMailOptions): Promise<SendMailResult> {
    const from = options.from || this.defaultFrom;
    const to = Array.isArray(options.to) ? options.to : [options.to];

    if (this.driver === 'resend' && this.resend) {
      try {
        const payload: any = {
          from,
          to,
          subject: options.subject,
          html: options.html,
          text: options.text,
        };

        if (options.replyTo) {
          payload.reply_to = options.replyTo;
        }
        if (options.cc) {
          payload.cc = Array.isArray(options.cc) ? options.cc : [options.cc];
        }
        if (options.bcc) {
          payload.bcc = Array.isArray(options.bcc) ? options.bcc : [options.bcc];
        }
        if (options.attachments && options.attachments.length > 0) {
          payload.attachments = options.attachments;
        }

        const res = await this.resend.emails.send(payload);

        if (res.error) {
          this.logger.error(
            `Resend gagal mengirim email ke ${to.join(', ')}: ${res.error.message}`,
          );
          return {
            success: false,
            error: res.error.message,
            driver: 'resend',
          };
        }

        this.logger.log(
          `Email berhasil terkirim via Resend ke ${to.join(', ')} [ID: ${res.data?.id}]`,
        );

        return {
          id: res.data?.id,
          success: true,
          driver: 'resend',
        };
      } catch (err: any) {
        this.logger.error(
          `Resend exception saat mengirim email ke ${to.join(', ')}: ${err.message}`,
          err.stack,
        );
        return {
          success: false,
          error: err.message,
          driver: 'resend',
        };
      }
    } else {
      // Driver: Log simulation (Print to console)
      this.logger.log(`\n================== [SIMULASI PENGIRIMAN EMAIL] ==================`);
      this.logger.log(`Dari    : ${from}`);
      this.logger.log(`Kepada  : ${to.join(', ')}`);
      this.logger.log(`Subjek  : ${options.subject}`);
      this.logger.log(`-----------------------------------------------------------------`);
      this.logger.log(options.text || 'Lihat konten HTML email di browser');
      this.logger.log(`=================================================================\n`);

      return {
        id: `simulated-${Date.now()}`,
        success: true,
        driver: 'log',
      };
    }
  }

  /**
   * Mengirim email tautan Reset Password
   */
  async sendPasswordResetEmail(
    to: string,
    data: PasswordResetEmailData,
  ): Promise<SendMailResult> {
    const { html, text } = generatePasswordResetTemplate(data);

    return this.sendMail({
      to,
      subject: 'Atur Ulang Kata Sandi - PT SS Travelink Official',
      html,
      text,
    });
  }

  /**
   * Mengirim email konfirmasi pembayaran invoice / kuitansi
   */
  async sendPaymentConfirmationEmail(
    to: string,
    data: PaymentConfirmationEmailData,
  ): Promise<SendMailResult> {
    const { html, text } = generatePaymentConfirmationTemplate(data);

    return this.sendMail({
      to,
      subject: `Konfirmasi Pembayaran ${data.invoiceNo} - PT SS Travelink Official`,
      html,
      text,
    });
  }

  /**
   * Getter driver aktif
   */
  getDriver(): 'resend' | 'log' {
    return this.driver;
  }
}
