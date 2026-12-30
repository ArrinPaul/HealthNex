// Shared by the health-data mutations and the vault / report forms: one set of rules.
export type HealthType = "symptom" | "medication" | "vitals" | "water_test";

export const MAX_NOTES = 2000;
const text = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

export function parseBP(bp: unknown): { sys: number; dia: number } | null {
  const m = typeof bp === "string" ? /^\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*$/.exec(bp) : null;
  return m ? { sys: Number(m[1]), dia: Number(m[2]) } : null;
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
const inRange = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;

// Validate and clean the type-specific `data`. Unknown keys are dropped.
export function cleanHealthData(type: HealthType, data: any): { data?: any; error?: string } {
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "Record details are missing" };
  // shortcut: absent fields pass (the forms require them); upgrade to required-per-type if other clients write records.
  const out: any = {};
  const str = (key: string, label: string, required: boolean) => {
    const raw = data[key];
    if (raw === undefined || raw === null) return null; // absent keys are allowed; present ones are checked
    if (raw === "") return required ? `${label} is required` : null;
    if (typeof raw !== "string") return `${label} must be text`;
    const t = text(raw);
    if (!t) return required ? `${label} is required` : null;
    if (t.length > 100) return `${label} must be 100 characters or fewer`;
    out[key] = t;
    return null;
  };
  const numeric = (key: string, label: string, lo: number, hi: number, unit: string, required = true) => {
    if (data[key] === undefined) return null;
    if (data[key] === "") return required ? `${label} is required` : null;
    const n = num(data[key]);
    if (!inRange(n, lo, hi)) return `${label} must be between ${lo} and ${hi}${unit}`;
    out[key] = n;
    return null;
  };
  let error: string | null = null;
  if (type === "vitals") {
    const bp = parseBP(data.bloodPressure);
    if (data.bloodPressure !== undefined && (!bp || !inRange(bp.sys, 50, 260) || !inRange(bp.dia, 30, 160) || bp.sys <= bp.dia)) {
      error = "Blood pressure must look like 120/80 (top 50 to 260, bottom 30 to 160, top higher than bottom)";
    } else if (bp) out.bloodPressure = `${bp.sys}/${bp.dia}`;
    error ||= numeric("heartRate", "Heart rate", 20, 250, " bpm");
    error ||= numeric("bloodSugar", "Blood sugar", 20, 800, " mg/dL");
    error ||= numeric("hydration", "Water intake", 0, 20, " litres");
  } else if (type === "symptom") {
    error = str("patientName", "Patient name", true);
    error ||= numeric("age", "Age", 0, 120, "");
    error ||= str("gender", "Gender", false);
  } else if (type === "medication") {
    error = str("name", "Medication name", true);
    error ||= str("dosage", "Dosage", false);
    error ||= str("frequency", "Frequency", false);
  } else {
    error = numeric("pH", "pH", 0, 14, "");
    error ||= numeric("turbidity", "Turbidity", 0, 1000, " NTU");
    error ||= str("source", "Water source", false);
  }
  if (error) return { error };
  // Keep the storage references that deleteHealthData relies on.
  for (const k of ["fileStorageId", "storageId"]) {
    if (typeof data[k] === "string" && data[k].length <= 200) out[k] = data[k];
  }
  return { data: out };
}

// Returns a friendly error or null. `now` is injectable for tests.
export function commonHealthError(
  f: { severity?: number; notes?: string; timestamp?: number; location?: any },
  now = Date.now()
): string | null {
  if (f.severity !== undefined && !(Number.isInteger(f.severity) && f.severity >= 1 && f.severity <= 10)) {
    return "Severity must be a whole number from 1 to 10";
  }
  if (f.notes !== undefined && f.notes.length > MAX_NOTES) return `Notes are too long (max ${MAX_NOTES} characters)`;
  if (f.timestamp !== undefined) {
    if (!Number.isFinite(f.timestamp) || f.timestamp < Date.UTC(1900, 0, 1)) return "Enter a real date";
    if (f.timestamp > now + 60_000) return "The date cannot be in the future";
  }
  const loc = f.location;
  if (loc) {
    if (!inRange(loc.latitude, -90, 90) || !inRange(loc.longitude, -180, 180)) return "Location coordinates are out of range";
    if (loc.address !== undefined && loc.address.length > 200) return "Location must be 200 characters or fewer";
  }
  return null;
}

export const cleanNotes = (n?: string) => (n === undefined ? undefined : text(n));
