import "server-only";

type ContactEmail = {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  html: string;
  text: string;
};

export async function sendContactEmail(apiKey: string, email: ContactEmail, idempotencyKey?: string) {
  // Provider error payloads can contain recipient information. Keep them out of application logs.
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(email),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) {
      await response.body?.cancel();
      return false;
    }
    const data = (await response.json()) as { id?: unknown } | null;
    return typeof data?.id === "string" && data.id.trim().length > 0;
  } catch {
    return false;
  }
}
