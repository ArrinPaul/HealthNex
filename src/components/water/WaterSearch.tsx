"use client";

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface WaterSearchProps {
  onResults: (results: any) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export default function WaterSearch({ onResults, loading, setLoading }: WaterSearchProps) {
  const { t } = useTranslation();
  const [location, setLocation] = useState('');

  const handleSearch = async () => {
    setLoading(true);
    
    try {
      let lat, lng;
      if (!location) {
        lat = 14.4673;
        lng = 78.8242;
      } else if (location.includes(',')) {
        const coords = location.split(',').map(c => parseFloat(c.trim()));
        lat = coords[0];
        lng = coords[1];
      } else {
        const geocodeResponse = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`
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
            location: location || 'Kadapa',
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
        location: location || 'Kadapa',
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
      toast.error('Water Quality Search Failed', { description: 'Please ensure the location is valid and try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border p-5 space-y-3 max-w-2xl">
      <div>
        <h2 className="text-base font-semibold">Check a place</h2>
        <p className="text-sm text-muted-foreground">Type a city name or coordinates.</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="location" className="text-sm font-medium">Place</Label>
          <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Mumbai, or 28.61, 77.20" className="h-11" onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
        </div>
        <Button onClick={handleSearch} disabled={loading} className="h-11">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
          {loading ? 'Checking…' : 'Check water risk'}
        </Button>
      </div>
    </div>
  );
}
