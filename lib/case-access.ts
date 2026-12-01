export const normEmail = (email: string) => email.trim().toLowerCase();

interface OwnedCase {
  complete: boolean;
  sample: boolean;
  ownerId?: string;
  intake: { email: string };
}

/** New cases use Firebase identity; legacy browser cases match a verified email. */
export function ownedBy(c: OwnedCase, email: string, userId: string): boolean {
  if (!c.complete) return false;
  if (userId === "demo") return c.sample && !c.ownerId;
  return c.ownerId ? c.ownerId === userId : normEmail(c.intake.email) === normEmail(email);
}
