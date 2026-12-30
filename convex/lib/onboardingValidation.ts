// Shared by the onboarding API route, the completeOnboarding mutation and the onboarding page.
export const GENDERS = ["male", "female", "non-binary", "prefer-not-to-say"];
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const stripControl = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, "").trim();

// Returns a friendly message, or null when the date of birth is a real past date aged 0-120.
export function dobError(dob: unknown, now = new Date()): string | null {
  if (typeof dob !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return "Enter your date of birth as a real date";
  const d = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== dob) return "Enter your date of birth as a real date";
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  if (d > today) return "Date of birth cannot be in the future";
  let age = today.getUTCFullYear() - d.getUTCFullYear();
  if (today.getUTCMonth() < d.getUTCMonth() || (today.getUTCMonth() === d.getUTCMonth() && today.getUTCDate() < d.getUTCDate())) age--;
  if (dob < "1900-01-01" || age > 120) return "Age must be between 0 and 120 years";
  return null;
}

export const genderError = (g: unknown) =>
  typeof g === "string" && GENDERS.includes(g.trim().toLowerCase().replace(/\s+/g, "-")) ? null : "Choose a gender from the list";

export const medicalConditionsError = (c: unknown) =>
  c === undefined ||
  (Array.isArray(c) && c.length <= 12 && c.every((x) => typeof x === "string" && stripControl(x).length <= 40))
    ? null
    : "Medical conditions: at most 12 entries of up to 40 characters each";

// Full check of an onboarding payload. Returns the first friendly error or null.
export function onboardingError(b: any): string | null {
  if (!b || typeof b !== "object") return "Invalid request";
  if (["state", "district", "address"].some((k) => b[k] !== undefined && typeof b[k] !== "string")) return "Invalid location";
  const e = dobError(b.dateOfBirth) || genderError(b.gender) || medicalConditionsError(b.medicalConditions);
  if (e) return e;
  if (b.bloodGroup !== undefined && b.bloodGroup !== "" && !BLOOD_GROUPS.includes(b.bloodGroup)) return "Choose a blood group from the list";
  if (b.occupation !== undefined && (typeof b.occupation !== "string" || stripControl(b.occupation).length > 100)) return "Occupation must be 100 characters or fewer";
  const { latitude, longitude } = b;
  if (latitude !== undefined && latitude !== null && !(typeof latitude === "number" && latitude >= -90 && latitude <= 90)) return "Latitude must be between -90 and 90";
  if (longitude !== undefined && longitude !== null && !(typeof longitude === "number" && longitude >= -180 && longitude <= 180)) return "Longitude must be between -180 and 180";
  return null;
}

// Phone: optional; digits, spaces and + - ( ) only, 7 to 20 characters.
export const phoneError = (p: string) =>
  /^[0-9 +\-()]{7,20}$/.test(p) && /\d{5}/.test(p.replace(/\D/g, "")) ? null : "Phone number must be 7 to 20 characters: digits, spaces and + - ( ) only";