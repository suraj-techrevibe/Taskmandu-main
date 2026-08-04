import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';
import logger from '../config/logger';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

export const isEmailEnabled = (): boolean => Boolean(env.SMTP_HOST);

export async function sendInvitationEmail(options: {
  to: string;
  name: string;
  roleName: string;
  inviteLink: string;
  invitedByName: string;
}): Promise<void> {
  const { to, name, roleName, inviteLink, invitedByName } = options;
  const subject = `You've been invited to Taskmandu as ${roleName}`;
  const text = [
    `Hi ${name},`,
    '',
    `${invitedByName} has invited you to join the Taskmandu workforce platform with the role of ${roleName}.`,
    '',
    `Accept your invitation here: ${inviteLink}`,
    '',
    'If you were not expecting this invitation, you can safely ignore or reject it.',
  ].join('\n');

  const smtp = getTransporter();
  if (!smtp) {
    logger.info(`📧 [DEV] Invitation email for ${to} (${roleName})`);
    logger.info(`🔗 [DEV] Invite link: ${inviteLink}`);
    return;
  }

  await smtp.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    text,
  });
  logger.info(`📧 Invitation email queued for ${to}`);
}
