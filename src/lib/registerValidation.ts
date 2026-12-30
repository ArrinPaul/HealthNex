// Step 1 of sign-up: returns a visible message, or null when name and email are fine.
export function validateAccountStep(name: string, email: string): string | null {
  if (name.trim().length < 2) return 'Enter your full name (at least 2 characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address, like name@example.org.';
  return null;
}
