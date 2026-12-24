export type WaterRisk = { level: 'Low' | 'Medium' | 'High'; reason: string };

/**
 * Transparent rule using only real weather inputs (current reading, mm in the last hour):
 *  rainfall >= 2.5 mm -> High, >= 0.5 mm -> Medium,
 *  otherwise hot (>= 32 C) and humid (>= 80 %) -> Medium, else Low.
 */
export function waterRisk({ temperature, rainfall, humidity }: { temperature: number; rainfall: number; humidity: number }): WaterRisk {
  if (rainfall >= 2.5) return { level: 'High', reason: 'Heavy rain raises the chance of contaminated water.' };
  if (rainfall >= 0.5) return { level: 'Medium', reason: 'Recent rain can wash dirt and germs into water sources.' };
  if (temperature >= 32 && humidity >= 80) return { level: 'Medium', reason: 'Hot, humid weather helps germs grow in stored water.' };
  return { level: 'Low', reason: 'No heavy rain or extreme heat right now.' };
}
