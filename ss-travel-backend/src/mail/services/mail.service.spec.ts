import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';

describe('MailService', () => {
  let service: MailService;
  let configService: ConfigService;

  describe('When RESEND_API_KEY is not set (Fallback to Log driver)', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          MailService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn((key: string) => {
                if (key === 'MAIL_DRIVER') return 'resend';
                if (key === 'RESEND_API_KEY') return null; // No key
                if (key === 'MAIL_FROM') return 'PT SS Travelink Official <onboarding@resend.dev>';
                return null;
              }),
            },
          },
        ],
      }).compile();

      service = module.get<MailService>(MailService);
      service.onModuleInit();
    });

    it('should be defined and fallback to log driver', () => {
      expect(service).toBeDefined();
      expect(service.getDriver()).toBe('log');
    });

    it('should send email in log mode and return simulated id', async () => {
      const result = await service.sendMail({
        to: 'customer@example.com',
        subject: 'Uji Coba Email',
        html: '<p>Halo</p>',
        text: 'Halo',
      });

      expect(result.success).toBe(true);
      expect(result.driver).toBe('log');
      expect(result.id).toMatch(/^simulated-\d+$/);
    });

    it('should send password reset email in log mode', async () => {
      const result = await service.sendPasswordResetEmail('driver@sstravelink.id', {
        name: 'Pak Budi',
        resetUrl: 'http://localhost:5173/reset-password?token=secret123',
        expiresInMinutes: 30,
      });

      expect(result.success).toBe(true);
      expect(result.driver).toBe('log');
    });

    it('should send payment confirmation email in log mode', async () => {
      const result = await service.sendPaymentConfirmationEmail('klien@pt-mitra.com', {
        customerName: 'PT Mitra Sejahtera Abadi',
        invoiceNo: 'INV/WIS/2612/0001',
        amount: 15000000,
        paymentDate: '14 Desember 2026',
        serviceType: 'Pariwisata / Charter',
        busName: 'SS-02 (Jetbus 5 Luxury)',
        viewUrl: 'http://localhost:5173/invoices/123',
      });

      expect(result.success).toBe(true);
      expect(result.driver).toBe('log');
    });
  });

  describe('When RESEND_API_KEY is provided (Resend driver)', () => {
    let mockResendSend: jest.Mock;

    beforeEach(async () => {
      mockResendSend = jest.fn();

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          MailService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn((key: string) => {
                if (key === 'MAIL_DRIVER') return 'resend';
                if (key === 'RESEND_API_KEY') return 're_test_key_123456';
                if (key === 'MAIL_FROM') return 'PT SS Travelink Official <onboarding@resend.dev>';
                return null;
              }),
            },
          },
        ],
      }).compile();

      service = module.get<MailService>(MailService);
      service.onModuleInit();

      // Mock internal resend instance
      (service as any).resend = {
        emails: {
          send: mockResendSend,
        },
      };
    });

    it('should be initialized with resend driver', () => {
      expect(service.getDriver()).toBe('resend');
    });

    it('should send email successfully via Resend API', async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: 'resend_email_id_abc' },
        error: null,
      });

      const result = await service.sendMail({
        to: 'user@example.com',
        subject: 'Notifikasi Tiket',
        html: '<b>Tiket Anda</b>',
      });

      expect(result.success).toBe(true);
      expect(result.id).toBe('resend_email_id_abc');
      expect(result.driver).toBe('resend');
      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ['user@example.com'],
          subject: 'Notifikasi Tiket',
        }),
      );
    });

    it('should handle Resend API error response gracefully', async () => {
      mockResendSend.mockResolvedValueOnce({
        data: null,
        error: { message: 'Invalid domain' },
      });

      const result = await service.sendMail({
        to: 'invalid@example.com',
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid domain');
      expect(result.driver).toBe('resend');
    });

    it('should handle thrown network exception gracefully', async () => {
      mockResendSend.mockRejectedValueOnce(new Error('Network timeout'));

      const result = await service.sendMail({
        to: 'test@example.com',
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network timeout');
      expect(result.driver).toBe('resend');
    });
  });
});
