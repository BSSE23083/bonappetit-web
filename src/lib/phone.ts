/**
 * Pakistani mobile numbers: +92 3XX XXXXXXX (10 digits after +92, starting with 3).
 * Accepts what people actually type: 0300 1234567, 300-1234567, +92 300 1234567, 923001234567.
 * Safe to use in both the browser and the server.
 */
export function parsePkMobile(input: string): string | null {
  let d = (input ?? "").replace(/\D/g, "");
  if (d.startsWith("0092")) d = d.slice(4);
  else if (d.startsWith("92") && d.length === 12) d = d.slice(2);
  else if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  return /^3[0-9]{9}$/.test(d) ? `92${d}` : null;
}

export const PK_MOBILE_ERROR = "Enter a valid Pakistani mobile number: 10 digits starting with 3, e.g. 300 1234567.";

/** "923001234567" -> "0300 1234567" */
export function prettyPkMobile(full: string) {
  const d = full.replace(/\D/g, "").replace(/^92/, "");
  return d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3)}` : full;
}
