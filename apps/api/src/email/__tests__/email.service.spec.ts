const mockSendMail = jest.fn(() => Promise.resolve());
const mockVerify = jest.fn(() => Promise.resolve());

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({ sendMail: mockSendMail, verify: mockVerify })),
}));

import { EmailService } from '../email.service';

function createConfig(overrides: Record<string, unknown> = {}) {
  const values: Record<string, unknown> = {
    SMTP_FROM: 'test@civicozero.local',
    SMTP_HOST: 'localhost',
    SMTP_PORT: 1025,
    ...overrides,
  };
  return { get: jest.fn((key: string) => values[key]) };
}

describe('EmailService', () => {
  beforeEach(() => {
    mockSendMail.mockClear();
    mockVerify.mockClear();
    const nodemailer = jest.requireMock('nodemailer');
    nodemailer.createTransport.mockClear();
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail, verify: mockVerify });
  });

  it('sends an email with the configured from address', async () => {
    const service = new EmailService(createConfig() as any);
    await service.send({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'test@civicozero.local', to: 'a@b.com', subject: 'Test' }),
    );
  });

  it('creates transport without auth when SMTP_USER/SMTP_PASS not set', () => {
    const nodemailer = jest.requireMock('nodemailer');
    nodemailer.createTransport.mockClear();

    new EmailService(createConfig() as any);
    expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({ auth: undefined }));
  });

  it('creates transport with auth when SMTP_USER and SMTP_PASS are set', () => {
    const nodemailer = jest.requireMock('nodemailer');
    nodemailer.createTransport.mockClear();

    new EmailService(createConfig({ SMTP_USER: 'user', SMTP_PASS: 'pass' }) as any);
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ auth: { user: 'user', pass: 'pass' } }),
    );
  });

  // ---- Per-studio SMTP override ----

  it('sends with studio SMTP override when provided', async () => {
    const service = new EmailService(createConfig() as any);
    const studioSmtp = {
      smtpHost: 'smtp.studio.com',
      smtpPort: 465,
      smtpUser: 'studiouser',
      smtpPassword: 'studiopass',
      senderEmail: 'studio@example.com',
      senderName: 'My Studio',
      useTls: true,
    };
    await service.send({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' }, studioSmtp);
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: '"My Studio" <studio@example.com>',
        to: 'a@b.com',
      }),
    );
  });

  it('uses senderEmail without name when senderName not set', async () => {
    const service = new EmailService(createConfig() as any);
    const studioSmtp = {
      smtpHost: 'smtp.studio.com',
      smtpPort: 465,
      senderEmail: 'studio@example.com',
      useTls: true,
    };
    await service.send({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' }, studioSmtp);
    expect(mockSendMail).toHaveBeenCalledWith(expect.objectContaining({ from: 'studio@example.com' }));
  });

  it('falls back to default from when studio has no sender', async () => {
    const service = new EmailService(createConfig() as any);
    const studioSmtp = {
      smtpHost: 'smtp.studio.com',
      smtpPort: 465,
      useTls: true,
    };
    await service.send({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' }, studioSmtp);
    expect(mockSendMail).toHaveBeenCalledWith(expect.objectContaining({ from: 'test@civicozero.local' }));
  });

  // ---- testConnection ----

  it('testConnection calls verify on studio transporter', async () => {
    const service = new EmailService(createConfig() as any);
    const result = await service.testConnection({
      smtpHost: 'smtp.studio.com',
      smtpPort: 587,
      smtpUser: 'u',
      smtpPassword: 'p',
      useTls: true,
    });
    expect(result).toBe(true);
    expect(mockVerify).toHaveBeenCalled();
  });

  it('testConnection propagates error from verify', async () => {
    mockVerify.mockRejectedValueOnce(new Error('Auth failed'));
    const service = new EmailService(createConfig() as any);
    await expect(service.testConnection({ smtpHost: 'smtp.bad.com', smtpPort: 587, useTls: false })).rejects.toThrow(
      'Auth failed',
    );
  });

  // ---- List-Unsubscribe headers ----

  it('adds List-Unsubscribe headers when unsubscribeUrl is provided', async () => {
    const service = new EmailService(createConfig() as any);
    await service.send({
      to: 'a@b.com',
      subject: 'Test',
      html: '<p>Hi</p>',
      unsubscribeUrl: 'https://api.civicozero.app/unsubscribe?token=abc',
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: {
          'List-Unsubscribe': '<https://api.civicozero.app/unsubscribe?token=abc>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }),
    );
  });

  it('omits List-Unsubscribe headers when unsubscribeUrl is not provided', async () => {
    const service = new EmailService(createConfig() as any);
    await service.send({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' });
    expect(mockSendMail).toHaveBeenCalledWith(expect.objectContaining({ headers: undefined }));
  });
});
