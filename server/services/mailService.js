import nodemailer from 'nodemailer';
import { getServerConfig } from '../config.js';
import { ServiceError } from './geminiService.js';

export async function sendPasswordResetEmail({ toEmail, fullName, resetUrl }, deps = {}) {
  const config = deps.config || getServerConfig();

  if (deps.mailer) {
    return deps.mailer.sendMail({
      to: toEmail,
      subject: 'Reset your CodeSaathi AI password',
      resetUrl,
      fullName,
    });
  }

  if (!config.smtp.isConfigured) {
    throw new ServiceError(
      'Email service (SMTP) is not configured on the server. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env to send password reset emails.',
      503,
      'SMTP_NOT_CONFIGURED'
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: 'CodeSaathi AI — Password Reset Request',
    text: `Hi ${fullName},\n\nUse the following link within 30 minutes to reset your CodeSaathi AI password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<p>Hi ${escapeHtml(fullName)},</p><p>Click the link below within 30 minutes to reset your <strong>CodeSaathi AI</strong> password:</p><p><a href="${escapeHtml(resetUrl)}">Reset Password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
