"use client";

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  MapPin, Phone, Search, 
  Hospital, Pill, 
  Navigation, Loader2, RefreshCw, ExternalLink, MapPinned
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { cleanTel } from '@/lib/utils';
import { lookupCoordsFromLocation } from '@/lib/location-utils';

interface Facility {
  id: string;
  name: string;
  type: string;
  address: string;
  phone: string;
  website: string;
  lat: number;
  lng: number;
  distance: number;
  openingHours: string;
  specialties: string[];
  operator: string;
  beds: number | null;
}

const FacilityCard = ({ facility }: { facility: Facility }) => (
  <li className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
    <div className="min-w-0 space-y-1">
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="font-sans text-base font-medium">{facility.name}</h3>
        <span className="text-xs font-mono font-semibold text-muted-foreground flex items-center gap-1">
          {facility.type === 'pharmacy' ? <Pill className="w-3.5 h-3.5" /> : <Hospital className="w-3.5 h-3.5" />}
          {facility.type === 'pharmacy' ? 'Pharmacy' : 'Hospital'}
        </span>
      </div>
      {facility.address && <p className="text-sm text-muted-foreground">{facility.address}</p>}
      <p className="text-xs font-mono font-semibold text-foreground tabular-nums">
        {facility.distance} km away{facility.phone && <span className="text-muted-foreground"> · {facility.phone}</span>}
      </p>
      <p className="text-sm text-muted-foreground">{facility.openingHours ? `Hours: ${facility.openingHours}` : 'Hours not listed'}</p>
      {facility.specialties.length > 0 && (
        <p className="text-sm text-muted-foreground">{facility.specialties.slice(0, 3).join(', ')}</p>
      )}
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {facility.phone && (
        <Button size="sm" variant="outline" className="h-11 sm:h-8" asChild><a href={`tel:${cleanTel(facility.phone)}`}><Phone className="w-4 h-4" /> Call</a></Button>
      )}
      <Button size="sm" variant="outline" className="h-11 sm:h-8" asChild>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}`} target="_blank" rel="noopener noreferrer">
          <Navigation className="w-4 h-4" /> Directions
        </a>
      </Button>
    </div>
  </li>
);

export default function ResourcesPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'hospital' | 'pharmacy'>('all');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('Detecting location...');

  // Derive location from user's onboarding profile
  const getProfileLocation = useCallback(() => {
    // Try direct coordinates first
    if (user?.userLocation?.latitude && user?.userLocation?.longitude) {
      const lat = user.userLocation.latitude;
      const lng = user.userLocation.longitude;
      const parts = [user.userLocation.district, user.userLocation.state].filter(Boolean);
      return { lat, lng, label: parts.join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
    }
    // Fallback: resolve from state/district even if lat/lng are 0
    if (user?.userLocation?.state) {
      const resolved = lookupCoordsFromLocation(user.userLocation.state, user.userLocation.district);
      if (resolved) {
        const parts = [user.userLocation.district, user.userLocation.state].filter(Boolean);
        return { lat: resolved.lat, lng: resolved.lng, label: parts.join(', ') };
      }
    }
    return null;
  }, [user]);

  const fetchFacilities = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/hospitals?lat=${lat}&lng=${lng}&radius=10&type=${filterType}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setFacilities(data.facilities || []);
    } catch (err: any) {
      setError('We could not load nearby facilities. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => {
    const profileLoc = getProfileLocation();

    // 1. If profile has valid coordinates, use them directly
    if (profileLoc) {
      setUserLocation({ lat: profileLoc.lat, lng: profileLoc.lng });
      setLocationLabel(profileLoc.label);
      return;
    }

    const fallbackToIP = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/');
        const data = await res.json();
        if (data && data.latitude && data.longitude) {
          const loc = { lat: data.latitude, lng: data.longitude };
          setUserLocation(loc);
          setLocationLabel(`${data.city}, ${data.region} (approximate)`);
          return;
        }
      } catch (e) {
        console.warn("IP Geolocation failed", e);
      }
      
      // Final Fallback: Delhi
      const delhi = { lat: 28.6139, lng: 77.2090 };
      setUserLocation(delhi);
      setLocationLabel('New Delhi (default, change below)');
    };

    // 2. Try browser geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setLocationLabel('Your current location');
        },
        (error) => {
          // 3. Geolocation denied/failed — use IP Geolocation
          fallbackToIP();
        },
        { timeout: 8000, maximumAge: 300000 }
      );
    } else {
      fallbackToIP();
    }
    // Detect once on mount; a manual city or a filter change must not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load facilities whenever the place or the type filter changes.
  useEffect(() => {
    if (userLocation) fetchFacilities(userLocation.lat, userLocation.lng);
  }, [userLocation, fetchFacilities]);

  const filtered = facilities.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.address.toLowerCase().includes(search.toLowerCase()) ||
    f.specialties.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );


  const [askingCity, setAskingCity] = useState(false);
  const [cityInput, setCityInput] = useState('');

  const handleManualLocation = async () => {
    const city = cityInput;
    if (city.trim() === '') return;
    setAskingCity(false);

    setLoading(true);
    setLocationLabel(`Searching for ${city}...`);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(city.trim())}`);
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setUserLocation({ lat: data.lat, lng: data.lng });
        setLocationLabel(String(data.name).trim());
      } else {
        toast.error(res.status === 404 ? "City not found. Please try another name." : (data.error || "Could not search for that place. Please try again."));
        setLocationLabel(locationLabel); // revert
        setLoading(false);
      }
    } catch (e) {
      toast.error("Failed to find location");
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-6 pb-6 -mt-0">
        <PageHeader
          eyebrow="Nearby care"
          title="Hospitals and pharmacies"
          description={<>Within 10 km of {locationLabel}.{' '}
            <button onClick={() => setAskingCity(true)} className="text-primary underline underline-offset-2 inline-flex items-center min-h-11 sm:min-h-0">Change location</button></>}
        />
        {askingCity && (
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); handleManualLocation(); }}>
            <Input aria-label="City name" autoFocus placeholder="City, e.g. Bangalore" value={cityInput} onChange={(e) => setCityInput(e.target.value)} className="h-11 w-full sm:w-64 text-base md:text-sm" />
            <Button type="submit" className="h-11">Search</Button>
            <Button type="button" variant="outline" className="h-11" onClick={() => setAskingCity(false)}>Cancel</Button>
          </form>
        )}

        <div className="rounded-md border-2 border-destructive/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">In an emergency, do not wait. Call the ambulance service.</p>
          <Button variant="destructive" size="lg" asChild><a href="tel:108"><Phone className="w-4 h-4" /> Call 108</a></Button>
        </div>

        {!error && <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex gap-2" role="group" aria-label="Facility type">
            {(['all', 'hospital', 'pharmacy'] as const).map(t => (
              <Button key={t} size="sm" className="h-11 sm:h-8" variant={filterType === t ? 'default' : 'outline'} aria-pressed={filterType === t} onClick={() => setFilterType(t)}>
                {t === 'all' ? 'All' : t === 'hospital' ? 'Hospitals' : 'Pharmacies'}
              </Button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input aria-label="Search facilities" placeholder="Search by name or place" value={search} onChange={(e) => setSearch(e.target.value)} className="h-11 sm:h-10 pl-9 text-base md:text-sm" />
          </div>
        </div>}

        {!loading && !error && (
          <p className="text-xs font-mono font-semibold text-muted-foreground tabular-nums">{filtered.length} found</p>
        )}

        {loading ? (
          <div className="flex items-center py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" /><span className="text-sm">Looking for facilities nearby…</span></div>
        ) : error ? (
          <div className="py-12 space-y-3">
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={() => userLocation && fetchFacilities(userLocation.lat, userLocation.lng)} disabled={!userLocation}>
              <RefreshCw className="w-4 h-4" /> Try again
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-sm text-muted-foreground">Nothing found. Try another search or change your location.</p>
        ) : (
          <ul className="divide-y divide-dashed divide-border border-y border-border">{filtered.map((f) => <FacilityCard key={f.id} facility={f} />)}</ul>
        )}

        <p className="text-sm text-muted-foreground">
          Facility data comes from OpenStreetMap contributors and may be out of date. Call ahead before you travel.
        </p>
      </div>
    </ProtectedRoute>
  );
}
