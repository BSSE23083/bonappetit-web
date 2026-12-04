import type { ShopSettings } from "@/db/schema";

/**
 * Order alerts for the bakery: an email (Resend) and a WhatsApp message (CallMeBot).
 * Both are optional and configured with environment variables, see DEPLOY.md.
 * Failures are logged and never block the customer's order.
 */
const SITE = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";

export const adminLink = (path: string) => (SITE ? `${SITE}${path}` : undefined);

async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return "skipped";
  const from = process.env.ORDER_EMAIL_FROM || "Bon Appétit Orders <onboarding@resend.dev>";
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.55;color:#1f2a26;white-space:pre-wrap">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()).filter(Boolean), subject, text, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return "sent";
}

async function sendWhatsApp(phone: string, text: string) {
  const key = process.env.CALLMEBOT_API_KEY;
  const to = (process.env.CALLMEBOT_PHONE || phone).replace(/\D/g, "");
  if (!key || !to) return "skipped";
  const url = `https://api.callmebot.com/whatsapp.php?phone=${to}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CallMeBot ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return "sent";
}

/** Sends the alert on every configured channel. Never throws. */
export async function alertBakery(settings: ShopSettings, subject: string, text: string) {
  const email = process.env.ORDER_EMAIL_TO || settings.notifyEmail;
  const results = await Promise.allSettled([sendEmail(email, subject, text), sendWhatsApp(settings.whatsappNumber, text)]);
  results.forEach((r, i) => {
    const ch = i === 0 ? "email" : "whatsapp";
    if (r.status === "rejected") console.error(`[notify] ${ch} failed:`, r.reason);
    else if (r.value === "skipped" && process.env.NODE_ENV !== "production") console.info(`[notify] ${ch} not configured, skipped`);
  });
}
