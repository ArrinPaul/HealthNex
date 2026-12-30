"use client";

import { useTranslation } from 'react-i18next';
import { Droplet, AlertTriangle, CheckCircle, Shield, Thermometer, CloudRain } from 'lucide-react';

interface WaterResultsProps {
  results: any;
}

export default function WaterResults({ results }: WaterResultsProps) {
  const { t } = useTranslation();

  const statusConfig = results.status === 'High'
    ? { text: 'text-destructive', edge: 'border-l-destructive', icon: AlertTriangle }
    : results.status === 'Medium'
    ? { text: 'text-warning', edge: 'border-l-warning', icon: AlertTriangle }
    : { text: 'text-success', edge: 'border-l-success', icon: CheckCircle };

  const fallbackRecommendations = [
    'Boil drinking water before use if you are unsure of its source.',
    'This is an estimate from the weather, not a test of your water. Follow your local water authority\'s notices.',
  ];

  const recommendations = results.recommendations.length > 0 ? results.recommendations : fallbackRecommendations;

  const StatusIcon = statusConfig.icon;

  const params = [
    { label: t('temperature'), value: results.parameters.temperature, unit: '°C', icon: Thermometer },
    { label: t('rainfall'), value: results.parameters.rainfall, unit: 'mm', icon: CloudRain },
    { label: t('humidity'), value: results.parameters.humidity, unit: '%', icon: Droplet },
  ];

  return (
    <>
      <div className="py-3 border-y border-dashed border-border flex items-start gap-3 text-xs text-foreground">
        <Shield className="w-4 h-4 shrink-0 mt-0.5 text-muted-foreground" />
        <div>
          <strong className="block font-mono font-semibold text-xs text-foreground">
            Estimate from the weather
          </strong>
          The risk comes from a simple rule using the current temperature, rainfall and humidity shown below. It is not a laboratory test or a sensor reading of your water.
        </div>
      </div>

      <section className={`sheet border-l-8 ${statusConfig.edge} p-5`}>
        <p className="text-xs font-mono font-semibold text-muted-foreground border-b-2 pb-2 mb-4">Risk result</p>
        <h3 className="text-2xl">{results.location}</h3>
        <p className="text-xs font-mono tabular-nums text-muted-foreground mt-1">
          Lat: {results.coordinates.lat}, Lng: {results.coordinates.lng}
        </p>
        <p className={`mt-4 inline-flex items-center gap-2 font-mono text-lg font-semibold ${statusConfig.text}`}>
          <StatusIcon className="w-5 h-5" />
          {results.status} estimated risk
        </p>
        <p className="mt-2 text-sm text-foreground">{results.reason}</p>
        {results.status === 'Low' && <p className="text-sm text-muted-foreground">Low estimated risk. This is not a test of your water.</p>}
      </section>

      <section className="border border-border bg-card">
        <p className="text-xs font-mono font-semibold text-muted-foreground border-b-2 px-4 py-2">Weather inputs</p>
        <dl className="divide-y divide-dashed divide-border">
          {params.map((param, index) => (
            <div key={index} className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="flex items-center gap-2 text-sm text-muted-foreground"><param.icon className="w-4 h-4" />{param.label}</dt>
              <dd className="font-mono tabular-nums text-lg font-semibold">{param.value}<span className="text-xs text-muted-foreground ml-1">{param.unit}</span></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border border-border bg-card">
        <p className="text-xs font-mono font-semibold text-muted-foreground border-b-2 px-4 py-2">Recommendations</p>
        <ul className="divide-y divide-dashed divide-border">
          {recommendations.map((rec: string, index: number) => (
            <li key={index} className="flex items-start gap-3 px-4 py-3">
              {results.status === 'Low'
                ? <CheckCircle className="w-4 h-4 text-success mt-0.5 shrink-0" />
                : <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />}
              <span className="text-sm text-foreground">{rec}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
