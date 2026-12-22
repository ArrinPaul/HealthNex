"use client";

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface DiseaseMapProps {
  hotspots?: Array<{
    lat: number;
    lng: number;
    cases: number;
    location: string;
    disease?: string;
  }>;
  selectedHotspot?: { lat: number; lng: number } | null;
}

// Reports are written by users, so anything put into popup HTML must be escaped.
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export default function DiseaseMap({ hotspots = [], selectedHotspot = null }: DiseaseMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current).setView([20.5937, 78.9629], 5); // Center of India

    // Muted basemap with Latin-script labels so the case markers are what stands out.
    // shortcut: CARTO's free tiles suit moderate traffic; get a tile plan or self-host before heavy production use.
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Sync Markers when hotspots change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Filter out invalid location coordinates to avoid misleading map pins
    const validHotspots = hotspots.filter(
      h => typeof h.lat === 'number' && !isNaN(h.lat) && typeof h.lng === 'number' && !isNaN(h.lng) && (h.lat !== 0 || h.lng !== 0)
    );

    validHotspots.forEach((hotspot) => {
      const severity = hotspot.cases > 30 ? 'high' : hotspot.cases > 15 ? 'medium' : 'low';
      const color = severity === 'high' ? '#dc2626' : severity === 'medium' ? '#d97706' : '#047857';
      // Area grows with case count but is capped so one large cluster cannot cover its neighbours.
      const size = Math.round(Math.min(44, 20 + Math.sqrt(Math.max(hotspot.cases, 0)) * 2.4));

      const icon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background-color: ${color}; width: ${size}px; height: ${size}px; border-radius: 50%; border: 2px solid #fff; opacity: 0.92; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 600; font-size: 12px; font-variant-numeric: tabular-nums;">${Number(hotspot.cases) || 0}</div>`,
        iconSize: [size, size],
      });

      const marker = L.marker([hotspot.lat, hotspot.lng], { icon })
        .addTo(map)
        .bindPopup(`<strong>${esc(hotspot.location)}</strong><br/>${esc(hotspot.disease || 'Unknown')}<br/>${Number(hotspot.cases) || 0} cases`);

      markersRef.current.push(marker);
    });
  }, [hotspots]);

  // Pan map when selectedHotspot changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedHotspot) return;

    map.setView([selectedHotspot.lat, selectedHotspot.lng], 9, {
      animate: true,
      duration: 1.2
    });

    // Find and open popup for this hotspot
    markersRef.current.forEach(marker => {
      const latLng = marker.getLatLng();
      // Use small tolerance for float comparison
      if (Math.abs(latLng.lat - selectedHotspot.lat) < 0.001 && Math.abs(latLng.lng - selectedHotspot.lng) < 0.001) {
        marker.openPopup();
      }
    });
  }, [selectedHotspot]);

  return <div ref={mapRef} className="w-full h-full min-h-[400px] rounded-lg" />;
}