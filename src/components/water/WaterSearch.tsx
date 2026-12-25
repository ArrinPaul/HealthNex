"use client";

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { parsePlace } from '@/lib/parsePlace';

interface WaterSearchProps {
  onResults: (results: any) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

// One clear message per cause.
function errorText(error: unknown): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'You are offline. Check your connection and try again.';
  const status = error instanceof HttpError ? error.status : 0;
  if (status === 429) return 'Too many searches. Please try again in a minute.';
  if (status === 404) return 'We could not find that place. Check the spelling or try a nearby town.';
  if (status === 400) return 'That place or location is not valid. Please check it and try again.';
  if (status === 502 || status === 503) return 'The weather service is not responding. Please try again in a few minutes.';
  return 'Something went wrong. Please try again.';
}

export default function WaterSearch({ onResults, loading, setLoading }: WaterSearchProps) {
  const { t } = useTranslation();
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');

  const handleSearch = async () => {
    const place = parsePlace(location);
    if (place.kind === 'empty' || place.kind === 'badCoords') {
      setError(place.kind === 'empty' ? 'Type a place name' : 'Latitude must be -90 to 90 and longitude -180 to 180');
      onResults(null);
      return;
    }
    setError('');
    setLoading(true);
    
    try {
      let lat, lng;
      if (place.kind === 'coords') {
        lat = place.lat;
        lng = place.lng;
      } else {
        const geocodeResponse = await fetch(`/api/geocode?q=${encodeURIComponent(place.name)}`);
        if (!geocodeResponse.ok) throw new HttpError(geocodeResponse.status);
        const geo = await geocodeResponse.json();
        lat = geo.lat;
        lng = geo.lng;
      }

      const response = await fetch(`/api/water-quality?lat=${lat}&lon=${lng}`);
      if (!response.ok) throw new HttpError(response.status);
      
      const data = await response.json();
      
      let aiAnalysis = [];
      try {
        const aiResponse = await fetch('/api/water-quality/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            location: location.trim(),
            coordinates: { lat, lng },
            waterQuality: data.waterQuality,
            weather: data.weather
          })
        });
        
        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiAnalysis = aiData.recommendations || [];
        }
      } catch {
        // AI analysis failed, continue without it
      }
      
      onResults({
        location: location.trim(),
        coordinates: { lat, lng },
        parameters: {
          temperature: Math.round(data.weather.temperature - 273.15),
          rainfall: data.weather.rainfall || 0,
          humidity: data.weather.humidity
        },
        status: data.waterQuality.riskLevel,
        reason: data.waterQuality.reason,
        recommendations: aiAnalysis.length > 0 ? aiAnalysis : []
      });
      
    } catch (error) {
      console.error(error);
      onResults(null); // do not leave the previous place's result under the new text
      const msg = errorText(error);
      setError(msg);
      toast.error('Water risk check failed', { id: 'water-search-error', description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-border bg-card p-5 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="location" className="text-xs font-mono font-semibold text-muted-foreground">Place to check</Label>
          <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or village name" className="h-11" onKeyDown={(e) => e.key === 'Enter' && handleSearch()} aria-invalid={!!error} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <Button onClick={handleSearch} disabled={loading} className="h-11">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
          {loading ? 'Checking…' : 'Check water risk'}
        </Button>
      </div>
    </div>
  );
}
