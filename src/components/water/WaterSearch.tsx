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
        const geocodeResponse = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place.name)}&limit=1`
        );
        const geocodeData = await geocodeResponse.json();
        
        if (geocodeData.length > 0) {
          lat = parseFloat(geocodeData[0].lat);
          lng = parseFloat(geocodeData[0].lon);
        } else {
          throw new Error('Location not found');
        }
      }

      const response = await fetch(`/api/water-quality?lat=${lat}&lon=${lng}`);
      if (!response.ok) throw new Error('Failed to fetch water quality data');
      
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
          ph: data.waterQuality.pH,
          turbidity: data.waterQuality.turbidity,
          temperature: Math.round(data.weather.temperature - 273.15),
          rainfall: data.weather.rainfall || 0,
          humidity: data.weather.humidity
        },
        status: data.waterQuality.riskLevel === 'High' ? 'Warning' : 'Safe',
        recommendations: aiAnalysis.length > 0 ? aiAnalysis : []
      });
      
    } catch (error) {
      console.error(error);
      onResults(null); // do not leave the previous place's result under the new text
      const msg = (error as Error)?.message === 'Location not found' ? 'We could not find that place. Check the spelling or try a nearby town.' : 'Please ensure the location is valid and try again.';
      setError(msg);
      toast.error('Water Quality Search Failed', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border p-5 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="location" className="text-sm font-medium">Place to check</Label>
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
