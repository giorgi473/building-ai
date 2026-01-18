import { Resend } from "resend";
import { env } from "../config/env";
import { logger } from "@iauristi/shared";

let resendClient: Resend | null = null;

/**
 * Initialize Resend client if API key is available
 */
function getResendClient(): Resend | null {
  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is required in production");
    }
    // In development, allow missing key (service can boot but emails won't send)
    return null;
  }

  if (!resendClient) {
    resendClient = new Resend(env.RESEND_API_KEY);
  }

  return resendClient;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send email via Resend
 * Returns true if sent successfully, false if Resend is not configured
 */
export async function sendEmail(
  options: SendEmailOptions
): Promise<boolean> {
  const client = getResendClient();

  if (!client) {
    logger.warn(
      { to: options.to, subject: options.subject },
      "Resend not configured, email not sent"
    );
    return false;
  }

  if (!env.RESEND_FROM_EMAIL) {
    logger.error("RESEND_FROM_EMAIL is not configured, skipping email send.");
    return false;
  }

  try {
    await client.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    logger.info({ to: options.to, subject: options.subject }, "Email sent via Resend");
    return true;
  } catch (error) {
    logger.error(
      {
        error: error instanceof Error ? error.message : String(error),
        to: options.to,
        subject: options.subject,
      },
      "Failed to send email via Resend"
    );
    throw error;
  }
}

