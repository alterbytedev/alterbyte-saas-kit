import "server-only";

import nodemailer from "nodemailer";
import { env } from "@/config/env";
import { reportError } from "./report-error";

const SMTP_HOST = env.SMTP_HOST;
const SMTP_PORT = env.SMTP_PORT;
const SMTP_USER = env.SMTP_USER;
const SMTP_PASS = env.SMTP_PASS;
const SMTP_FROM = env.SMTP_FROM;
const isProd = env.isProduction;

/**
 * Send an email using Nodemailer (Prod) or log to terminal (Dev).
 */
export async function sendEmail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  if (!isProd && !SMTP_HOST) {
    console.log("-----------------------------------------");
    console.log(`EMULATION: Sending email to ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${text}`);
    console.log("-----------------------------------------");
    return;
  }

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    await reportError(new Error("Email not sent: SMTP_HOST, SMTP_USER or SMTP_PASS is missing"), "email");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  try {
    await transporter.sendMail({
      from: SMTP_FROM,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    // The person is not told, so this is the only sign that mail is broken.
    await reportError(error, "email");
  }
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** Has no secret link: the invitation waits in the account with this email address. */
export async function sendWorkspaceInviteEmail(email: string, workspace: string, invitedBy: string) {
  const link = `${env.APP_URL}/dashboard/workspace`;
  await sendEmail({
    to: email,
    subject: `Invitation to ${workspace}`,
    text: `${invitedBy} invites you to ${workspace}. Sign in or sign up with ${email} to accept within 7 days: ${link}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-top: 0;">Invitation to ${escapeHtml(workspace)}</h2>
        <p style="color: #4b5563; line-height: 1.5;">${escapeHtml(invitedBy)} invites you to work together. Sign in or sign up with this email address to accept.</p>
        <div style="margin: 32px 0;">
          <a href="${link}" style="background-color: #111827; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; display: inline-block;">View invitation</a>
        </div>
        <p style="color: #9ca3af; font-size: 12px;">The invitation ends after 7 days. If you do not know the sender, you can ignore this email.</p>
      </div>
    `,
  });
}

/** Password reset link as sent by Better Auth (`sendResetPassword` callback). */
export async function sendPasswordResetEmail(email: string, resetLink: string) {
  await sendEmail({
    to: email,
    subject: "Reset your password",
    text: `Reset your password by clicking this link: ${resetLink}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-top: 0;">Reset your password</h2>
        <p style="color: #4b5563; line-height: 1.5;">We received a request to reset your password. Click the button below to choose a new password.</p>
        <div style="margin: 32px 0;">
          <a href="${resetLink}" style="background-color: #111827; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; display: inline-block;">Reset password</a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="color: #6b7280; font-size: 14px; word-break: break-all;">${resetLink}</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 32px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });
}

/** Verification link as sent by Better Auth (`sendVerificationEmail` callback). */
export async function sendVerificationEmailLink(email: string, verifyLink: string) {
  await sendEmail({
    to: email,
    subject: "Verify your email",
    text: `Please verify your email by clicking this link: ${verifyLink}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-top: 0;">Verify your email</h2>
        <p style="color: #4b5563; line-height: 1.5;">Thank you for signing up. Please click the button below to verify your email address and unlock all features.</p>
        <div style="margin: 32px 0;">
          <a href="${verifyLink}" style="background-color: #111827; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; display: inline-block;">Verify Email</a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="color: #6b7280; font-size: 14px; word-break: break-all;">${verifyLink}</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 32px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">This link will expire soon.</p>
      </div>
    `,
  });
}

