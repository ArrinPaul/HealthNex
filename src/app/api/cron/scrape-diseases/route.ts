import { NextRequest, NextResponse } from "next/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "../../../../../convex/_generated/api";
import { timingSafeEqual } from "crypto";
function safeEqual(a: string | null, b: string) {
  if (!a || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function parseHeadlineCases(casesMatch: RegExpMatchArray | null): number | null {
  if (!casesMatch) return null;
  const casesStr = casesMatch[1].replace(/,/g, "");
  const cases = parseInt(casesStr, 10);
  if (isNaN(cases) || cases <= 0) return null;
  return cases;
}

export async function GET(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      console.error("CRON_SECRET is not configured; refusing to run scrape-diseases");
      return NextResponse.json({ error: "Cron secret is not configured" }, { status: 500 });
    }

    const authHeader = request.headers.get("authorization");
    let isAuthorized = Boolean(authHeader && safeEqual(authHeader, `Bearer ${cronSecret}`));
    if (!isAuthorized && authHeader?.startsWith("Bearer ") && process.env.JWT_SECRET) {
      try {
        const { JWTService } = await import("@/lib/jwt");
        const token = authHeader.slice(7);
        const payload = JWTService.verifyToken(token);
        if (payload && payload.role === "admin") {
          isAuthorized = true;
        }
      } catch {
        // Fall through to unauthorized
      }
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch Live Unstructured Outbreak News (Broadened telemetry)
    const queries = [
      "disease+outbreak+cases+India",
      "cholera+typhoid+waterborne+outbreak+India",
      "dengue+malaria+zika+chikungunya+India",
      "tuberculosis+respiratory+covid+flu+India"
    ];
    
    // Parallel with a timeout so one slow feed cannot eat the whole function time limit.
    const feeds = await Promise.all(queries.map(async (q) => {
      try {
        const res = await fetch(`https://news.google.com/rss/search?q=${q}&hl=en-IN&gl=IN&ceid=IN:en`, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return [];
        const text = await res.text();
        return [...text.matchAll(/<title>(.*?)<\/title>/g)].map(m => m[1]).slice(1, 15); // Top 15 from each
      } catch (e) {
        console.error("RSS fetch failed for", q, e);
        return [];
      }
    }));
    const allTitles: string[] = feeds.flat();
    
    // Deduplicate titles
    const titles = [...new Set(allTitles)];
    
    const diseaseRegex = /(Ebola|Measles|Cholera|Mpox|Dengue|Malaria|Polio|COVID-19|Influenza|Zika|Typhoid|Nipah|Chikungunya|Tuberculosis|Yellow Fever|Rabies|Lassa Fever|Marburg|Plague|Hepatitis|HIV|Anthrax|Tetanus|Diphtheria|Pertussis|Rubella|Mumps|SARS|MERS|Avian Flu|Swine Flu|Leishmaniasis|Leprosy|Meningitis|Norovirus|Rotavirus)/i;
    const casesRegex = /([0-9,]+)\s*(cases|infections|deaths|patients)/i;
    
    // Heavily focused on all Indian States and UTs
    const locationRegex = /(India|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Andaman|Chandigarh|Delhi|Jammu|Ladakh|Lakshadweep|Puducherry|Mumbai|Bengaluru|Chennai|Kolkata)/i;

    const gpsMap: Record<string, { lat: number, lng: number }> = {
      "india": { lat: 22.9, lng: 79.2 },
      "andhra pradesh": { lat: 15.9129, lng: 79.7400 },
      "arunachal pradesh": { lat: 28.2180, lng: 94.7278 },
      "assam": { lat: 26.2006, lng: 92.9376 },
      "bihar": { lat: 25.0961, lng: 85.3131 },
      "chhattisgarh": { lat: 21.2787, lng: 81.8661 },
      "goa": { lat: 15.2993, lng: 74.1240 },
      "gujarat": { lat: 22.2587, lng: 71.1924 },
      "haryana": { lat: 29.0588, lng: 76.0856 },
      "himachal pradesh": { lat: 31.1048, lng: 77.1734 },
      "jharkhand": { lat: 23.6102, lng: 85.2799 },
      "karnataka": { lat: 15.3173, lng: 75.7139 },
      "kerala": { lat: 10.8505, lng: 76.2711 },
      "madhya pradesh": { lat: 22.9734, lng: 78.6569 },
      "maharashtra": { lat: 19.7515, lng: 75.7139 },
      "manipur": { lat: 24.6637, lng: 93.9063 },
      "meghalaya": { lat: 25.4670, lng: 91.3662 },
      "mizoram": { lat: 23.1645, lng: 92.9376 },
      "nagaland": { lat: 26.1584, lng: 94.5624 },
      "odisha": { lat: 20.9517, lng: 85.0985 },
      "punjab": { lat: 31.1471, lng: 75.3412 },
      "rajasthan": { lat: 27.0238, lng: 74.2179 },
      "sikkim": { lat: 27.5330, lng: 88.5122 },
      "tamil nadu": { lat: 11.1271, lng: 78.6569 },
      "telangana": { lat: 18.1124, lng: 79.0193 },
      "tripura": { lat: 23.9408, lng: 91.9882 },
      "uttar pradesh": { lat: 26.8467, lng: 80.9462 },
      "uttarakhand": { lat: 30.0668, lng: 79.0193 },
      "west bengal": { lat: 22.9868, lng: 87.8550 },
      "andaman": { lat: 11.7401, lng: 92.6586 },
      "chandigarh": { lat: 30.7333, lng: 76.7794 },
      "delhi": { lat: 28.7041, lng: 77.1025 },
      "jammu": { lat: 33.7782, lng: 76.5762 },
      "ladakh": { lat: 34.1526, lng: 77.5771 },
      "lakshadweep": { lat: 10.5667, lng: 72.6417 },
      "puducherry": { lat: 11.9416, lng: 79.8083 },
      "mumbai": { lat: 19.0760, lng: 72.8777 },
      "bengaluru": { lat: 12.9716, lng: 77.5946 },
      "chennai": { lat: 13.0827, lng: 80.2707 },
      "kolkata": { lat: 22.5726, lng: 88.3639 }
    };

    const seenCombos = new Set<string>();
    let outbreaksExtracted = 0;

    // 1. Primary Pipeline: Heuristic Regex Parser
    for (const title of titles) {
      const dMatch = title.match(diseaseRegex);
      const lMatch = title.match(locationRegex);
      const cMatch = title.match(casesRegex);
      
      if (dMatch && lMatch) {
        const parsedCases = parseHeadlineCases(cMatch);
        if (parsedCases === null) {
          // Do not fabricate case counts when none are found in the headline
          continue;
        }

        const diseaseName = dMatch[1].charAt(0).toUpperCase() + dMatch[1].slice(1).toLowerCase();
        const locName = lMatch[1].toLowerCase();
        const comboKey = `${diseaseName}-${locName}`;

        if (seenCombos.has(comboKey)) continue;
        seenCombos.add(comboKey);

        const coords = gpsMap[locName];
        if (!coords) continue;

        await fetchMutation(api.diseases.insertAutomatedDailyData, {
          secret: cronSecret,
          disease: diseaseName,
          cases: parsedCases,
          deaths: 0,
          recovered: 0,
          latitude: coords.lat,
          longitude: coords.lng,
          location: locName.toUpperCase(),
        });
        outbreaksExtracted++;
      }
    }

    // 2. Fallback Pipeline: Groq Cloud Llama-3 AI Parser
    if (outbreaksExtracted === 0 && process.env.GROQ_API_KEY) {
      console.log("Heuristic parser found 0 outbreaks. Engaging Groq LLM Fallback...");
      
      const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(20000),
        headers: {
          "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "groq/compound",
          messages: [
            { 
              role: "system", 
              content: "You are a medical intelligence AI. Extract disease outbreaks explicitly reported with numbers from the headlines. Return ONLY a raw JSON array of objects: [{\"disease\": \"name\", \"cases\": number, \"location\": \"country\"}]. If no explicit case count exists, do not guess or include it. Do not wrap in markdown or backticks." 
            },
            { role: "user", content: titles.slice(0, 10).join("\n") }
          ],
          temperature: 0.1
        })
      });

      if (groqResponse.ok) {
        const groqData = await groqResponse.json();
        let rawText = groqData.choices[0].message.content.trim();
        
        if (rawText.startsWith("```")) {
          rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        }

        try {
          const aiOutbreaks = JSON.parse(rawText);
          
          if (Array.isArray(aiOutbreaks)) {
            for (const outbreak of aiOutbreaks) {
              if (
                !outbreak.disease ||
                typeof outbreak.cases !== "number" ||
                isNaN(outbreak.cases) ||
                outbreak.cases <= 0
              ) {
                continue;
              }

              const locName = (outbreak.location || "").toLowerCase();
              const coords = gpsMap[locName] || { lat: 22.9, lng: 79.2 }; // India fallback

              await fetchMutation(api.diseases.insertAutomatedDailyData, {
                secret: cronSecret,
                disease: String(outbreak.disease).trim(),
                cases: Math.round(outbreak.cases),
                deaths: 0,
                recovered: 0,
                latitude: coords.lat,
                longitude: coords.lng,
                location: (outbreak.location || "Unknown").toUpperCase(),
              });
              outbreaksExtracted++;
            }
          }
        } catch (jsonErr) {
          console.error("Failed to parse Groq response JSON:", jsonErr);
        }
      }
    }

    return NextResponse.json({ success: true, message: "Scraped successfully", extractedCount: outbreaksExtracted });
  } catch (error: any) {
    console.error("Scraping failed:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
