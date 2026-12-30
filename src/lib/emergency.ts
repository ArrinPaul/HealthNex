// Single list of emergency phrases. Checked BEFORE any AI call (chatbot, symptom checker, /ai-features).
export const EMERGENCY_ADVICE =
  'This may be an emergency. Call 108 (ambulance) or 112 now, or go to the nearest hospital. Do not wait for an online answer.';

const EMERGENCY_PATTERNS: RegExp[] = [
  /chest\s*(pain|tightness|pressure)/,
  /(cannot|can not|can't|cant|unable to)\s*breathe?/,
  /(difficulty|trouble)\s*breathing/,
  /shortness of breath|short of breath/,
  /unconscious|passed out|not responding|unresponsive/,
  /(severe|heavy|uncontrol\w*|a lot of)\s*bleeding|bleeding (a lot|heavily|badly)/,
  /stroke|face (is )?drooping|slurred speech|one side (of (the|my) body )?(is )?(weak|numb)/,
  /seizure|convulsion|\bfits?\b/,
  /suicid|kill myself|end my life|want to die/,
  /snake\s*bite|bitten by (a )?snake/,
  /poison/,
  /bleeding.*pregnan|pregnan.*bleeding/,
  // Hindi (Devanagari)
  /सीने में दर्द/,
  /साँस नहीं|सांस नहीं|सांस लेने में (तकलीफ|दिक्कत)/,
  /बेहोश/,
  /आत्महत्या/,
  /साँप ने काट|सांप ने काट/,
  /ज़हर|जहर/,
];

export function isEmergencyText(text: string | null | undefined): boolean {
  if (!text) return false;
  const t = text.toLowerCase().replace(/[’‘]/g, "'");
  return EMERGENCY_PATTERNS.some((p) => p.test(t));
}
