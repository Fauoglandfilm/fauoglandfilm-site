import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160),
  email: z.string().trim().email().max(160),
  message: z.string().trim().min(12).max(4000),
  website: z.string().trim().max(2000).optional().default(""),
  turnstileToken: z.string().trim().max(2048).optional().default(""),
});

export type ContactFormPayload = z.infer<typeof contactFormSchema>;

export const contactErrors = {
  unsupported: { no: "Ugyldig innholdstype.", en: "Unsupported submission format." },
  invalid: { no: "Sjekk feltene og prøv igjen.", en: "Check the fields and try again." },
  too_large: { no: "Henvendelsen er for stor.", en: "Your message is too large." },
  rate_limited: { no: "Vent litt og prøv igjen.", en: "Wait a moment and try again." },
  bot_check: { no: "Bekreft at du ikke er en robot og prøv igjen.", en: "Please confirm that you are not a robot and try again." },
  unavailable: { no: "Kontaktskjemaet er midlertidig utilgjengelig. Prøv igjen senere eller kontakt oss direkte.", en: "The contact form is temporarily unavailable. Try again later or contact us directly." },
  unconfirmed: { no: "Vi kunne ikke bekrefte at henvendelsen kom frem. Du kan prøve igjen eller kontakte oss direkte.", en: "We could not confirm receipt of your message. You can retry or contact us directly." },
} as const;

export type ContactError = keyof typeof contactErrors;
export type ContactResponse =
  | { ok: true; confirmation: "queued" | "unconfirmed" }
  | { ok: false; code: ContactError; message: string };

export function normalizeContactFormPayload(payload: ContactFormPayload): ContactFormPayload {
  return {
    name: payload.name.trim(),
    company: payload.company.trim(),
    email: payload.email.trim(),
    message: payload.message.trim(),
    website: payload.website.trim(),
    turnstileToken: payload.turnstileToken.trim(),
  };
}

export function isContactFormSpam(payload: ContactFormPayload) {
  return payload.website.trim().length > 0;
}
