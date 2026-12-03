import { NextResponse } from "next/server";
import { z, ZodError } from "zod";

import {
  contactErrors,
  contactFormSchema,
  isContactFormSpam,
  type ContactError,
  type ContactResponse,
} from "@/lib/contact-form";
import { sendContactEmail } from "@/lib/resend";
import {
  buildConfirmationEmail,
  buildNotificationEmail,
} from "@/lib/server/contact-email";
import {
  getClientIp,
  limitContactRequest,
  verifyContactTurnstileToken,
} from "@/lib/server/contact-protection";
import { getResendConfig } from "@/lib/server/resend-config";

const JSON_MIME_TYPE = "application/json";
const ALLOW_HEADER = "POST, OPTIONS";
const MAX_CONTACT_REQUEST_BYTES = 24_000;

function jsonResponse(
  body: ContactResponse,
  status = 200,
  headers?: HeadersInit,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function hasJsonContentType(request: Request) {
  const contentType = request.headers.get("content-type");

  return typeof contentType === "string" && contentType.toLowerCase().includes(JSON_MIME_TYPE);
}

function getContentLength(request: Request) {
  const value = Number(request.headers.get("content-length") ?? "");

  return Number.isFinite(value) ? value : null;
}

export function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: ALLOW_HEADER,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const language = /^en\b/i.test(request.headers.get("accept-language") ?? "") ? "en" : "no";
  const failure = (code: ContactError, status: number, headers?: HeadersInit) =>
    jsonResponse({ ok: false, code, message: contactErrors[code][language] }, status, headers);

  if (!hasJsonContentType(request)) {
    return failure("unsupported", 415);
  }

  const rateLimit = await limitContactRequest(request);

  if (!rateLimit.success) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000));

    return failure("rate_limited", 429, { "Retry-After": String(retryAfterSeconds) });
  }

  const contentLength = getContentLength(request);

  if (contentLength !== null && contentLength > MAX_CONTACT_REQUEST_BYTES) {
    return failure("too_large", 413);
  }

  try {
    const json = await request.json();
    const payload = contactFormSchema.parse(json);

    if (isContactFormSpam(payload)) {
      return failure("invalid", 400);
    }

    const ipAddress = getClientIp(request);
    const turnstile = await verifyContactTurnstileToken(payload.turnstileToken, ipAddress);

    if (!turnstile.success) {
      return failure("bot_check", 400);
    }

    const { apiKey, fromEmail: from, toEmail: to } = getResendConfig();
    if (!apiKey) {
      console.warn("[contact] delivery unavailable");
      return failure("unavailable", 503);
    }

    const submissionId = z.uuid().safeParse(request.headers.get("idempotency-key")).data;
    const notificationAccepted = await sendContactEmail(apiKey, {
      from,
      to: [to],
      reply_to: payload.email,
      ...buildNotificationEmail(payload),
    }, submissionId ? `contact-notification/${submissionId}` : undefined);
    if (!notificationAccepted) {
      console.error("[contact] notification acceptance unconfirmed");
      return failure("unconfirmed", 502);
    }

    const confirmationAccepted = await sendContactEmail(apiKey, {
      from,
      to: [payload.email],
      reply_to: to,
      ...buildConfirmationEmail(payload),
    }, submissionId ? `contact-confirmation/${submissionId}` : undefined);
    if (!confirmationAccepted) {
      console.warn("[contact] customer confirmation unconfirmed");
    }
    return jsonResponse({ ok: true, confirmation: confirmationAccepted ? "queued" : "unconfirmed" });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) {
      return failure("invalid", 400);
    }

    console.error("[contact] submit failed");
    return failure("unconfirmed", 502);
  }
}
