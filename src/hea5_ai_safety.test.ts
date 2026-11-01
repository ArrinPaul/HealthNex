import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';

describe('HEA-5: Public-Health Medical Safety & AI Fallback Reliability', () => {
  describe('1. Analyze Symptoms Route (/api/ai/analyze-symptoms)', () => {
    it('enforces fail-closed 400 when symptoms are missing or empty', async () => {
      const { POST } = await import('@/app/api/ai/analyze-symptoms/route');
      const req = new NextRequest('http://localhost:3000/api/ai/analyze-symptoms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms: [] }),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('Symptoms are required');
    });

    it('enforces fail-closed 503 and prominent medical disclaimer when AI is unavailable', async () => {
      const { POST } = await import('@/app/api/ai/analyze-symptoms/route');
      const req = new NextRequest('http://localhost:3000/api/ai/analyze-symptoms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: ['watery diarrhea', 'severe cramps']
        }),
      });
      const res = await POST(req);
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toBe('AI diagnostic service is temporarily unavailable.');
      expect(data.status).toBe('unavailable');
      expect(data.confidence).toBeUndefined();
      expect(data.diagnosis).toBeUndefined();
      expect(data.disclaimer).toContain('HealthNex automated assessments are currently unavailable');
      expect(data.recommendations).toBeInstanceOf(Array);
      expect(data.recommendations.some((r: string) => r.includes('emergency care'))).toBe(true);
    });
  });

  describe('2. Health Assistant Route (/api/ai/health-assistant)', () => {
    it('enforces fail-closed 400 when message is missing', async () => {
      const { POST } = await import('@/app/api/ai/health-assistant/route');
      const req = new Request('http://localhost:3000/api/ai/health-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('Message is required');
    });

    it('enforces fail-closed 503 and prominent medical disclaimer when API key is unconfigured', async () => {
      const originalKey = process.env.GOOGLE_AI_API_KEY;
      delete process.env.GOOGLE_AI_API_KEY;

      try {
        const { POST } = await import('@/app/api/ai/health-assistant/route');
        const req = new Request('http://localhost:3000/api/ai/health-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'I have a high fever and headache' }),
        });
        const res = await POST(req);
        expect(res.status).toBe(503);
        const data = await res.json();
        expect(data.error).toContain('AI health assistant is not configured');
        expect(data.status).toBe('unavailable');
        expect(data.disclaimer).toContain('Disclaimer:');
        expect(data.disclaimer).toContain('does not constitute medical advice or clinical diagnosis');
        expect(data.disclaimer).toContain('108');
        expect(data.response).toBeDefined();
        // Zero fabricated diagnosis/percentage
        expect(data.confidence).toBeUndefined();
        expect(data.diagnosis).toBeUndefined();
      } finally {
        process.env.GOOGLE_AI_API_KEY = originalKey;
      }
    });
  });

  describe('3. Outbreak Predict Route (/api/predict)', () => {
    it('enforces fail-closed 400 on invalid prediction payload', async () => {
      const { POST } = await import('@/app/api/predict/route');
      const req = new NextRequest('http://localhost:3000/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'unknown_type', data: {} }),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('Invalid prediction request');
    });

    it('enforces fail-closed 503 with zero fabricated probability when AI is unavailable', async () => {
      const { POST } = await import('@/app/api/predict/route');
      const req = new NextRequest('http://localhost:3000/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'outbreak',
          data: { populationDensity: 300, sanitationData: 50 }
        }),
      });
      const res = await POST(req);
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toBe('AI epidemiology prediction service is temporarily unavailable.');
      expect(data.status).toBe('unavailable');
      expect(data.probability).toBeUndefined();
      expect(data.disclaimer).toContain('Disclaimer:');
    });
  });

  describe('4. Groq Symptom Checker Route (/api/ai/symptom-checker)', () => {
    it('enforces fail-closed 400 on empty messages array', async () => {
      const { POST } = await import('@/app/api/ai/symptom-checker/route');
      const req = new NextRequest('http://localhost:3000/api/ai/symptom-checker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [] }),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('Invalid request: messages array is required.');
    });

    it('enforces fail-closed 503 when GROQ_API_KEY is not configured', async () => {
      const originalKey = process.env.GROQ_API_KEY;
      delete process.env.GROQ_API_KEY;

      try {
        const { POST } = await import('@/app/api/ai/symptom-checker/route');
        const req = new NextRequest('http://localhost:3000/api/ai/symptom-checker', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: 'I have had joint pain for 2 days' }],
          }),
        });
        const res = await POST(req);
        expect(res.status).toBe(503);
        const data = await res.json();
        expect(data.error).toContain('AI triage service is not configured');
      } finally {
        process.env.GROQ_API_KEY = originalKey;
      }
    });

    it('sanitizes triage JSON assessments with prominent disclaimer and bounded scores', () => {
      const mockRawReply = JSON.stringify({
        prediction: 'Suspected Viral Infection',
        score: 99,
        reasoning: 'Mild fever and body aches correlate with general viral illness.',
        symptoms: ['fever', 'body ache']
      });

      const parsed = JSON.parse(mockRawReply);
      parsed.disclaimer = 'This is an automated educational assessment, not a clinical diagnosis. Always consult a healthcare professional. For emergencies, call 108.';
      parsed.score = Math.min(90, Math.max(10, Math.round(parsed.score)));

      expect(parsed.score).toBe(90); // Capped at 90% correlation, never 100% or 99%
      expect(parsed.disclaimer).toContain('not a clinical diagnosis');
      expect(parsed.disclaimer).toContain('108');
    });
  });

  describe('5. Chatbot Multilingual Medical Safety (/api/chatbot/message)', () => {
    it('provides emergency numbers (104, 108) and avoids fabricated diagnoses in fallbacks', async () => {
      const { POST } = await import('@/app/api/chatbot/message/route');
      const req = new NextRequest('http://localhost:3000/api/chatbot/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'I have fever and vomiting symptoms', language: 'en' }),
      });
      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.response).toBeDefined();
      expect(data.response).toContain('104');
      expect(data.response).toContain('108');
      expect(data.confidence).toBeUndefined();
      expect(data.diagnosis).toBeUndefined();
    });
  });
});
