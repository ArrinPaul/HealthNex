"use client";

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Droplet, AlertTriangle, CheckCircle, Shield, Thermometer, CloudRain } from 'lucide-react';

interface WaterResultsProps {
  results: any;
}

export default function WaterResults({ results }: WaterResultsProps) {
  const { t } = useTranslation();

  const statusConfig = results.status === 'High'
    ? { bg: 'bg-rose-500/10', border: 'border-rose-500/25', text: 'text-rose-400', badge: 'bg-rose-500/20 text-rose-400 border border-rose-500/30', icon: AlertTriangle }
    : results.status === 'Medium'
    ? { bg: 'bg-amber-500/10', border: 'border-amber-500/25', text: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/30', icon: AlertTriangle }
    : { bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', text: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30', icon: CheckCircle };

  const fallbackRecommendations = [
    'Boil drinking water before use if you are unsure of its source.',
    'This is an estimate from the weather, not a test of your water. Follow your local water authority\'s notices.',
  ];

  const recommendations = results.recommendations.length > 0 ? results.recommendations : fallbackRecommendations;

  const StatusIcon = statusConfig.icon;

  const params = [
    { label: t('temperature'), value: results.parameters.temperature, unit: '°C', icon: Thermometer, color: 'text-rose-400', bg: 'bg-rose-500/15' },
    { label: t('rainfall'), value: results.parameters.rainfall, unit: 'mm', icon: CloudRain, color: 'text-cyan-400', bg: 'bg-cyan-500/15' },
    { label: t('humidity'), value: results.parameters.humidity, unit: '%', icon: Droplet, color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
  ];

  return (
    <>
      {/* Provenance Notice */}
      <div className="p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-3 text-xs text-foreground">
        <Shield className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
        <div>
          <strong className="block font-semibold text-xs text-foreground">
            Estimate from the weather
          </strong>
          The risk comes from a simple rule using the current temperature, rainfall and humidity shown below. It is not a laboratory test or a sensor reading of your water.
        </div>
      </div>

      {/* Status Card */}
      <Card className={`bg-card border ${statusConfig.border} rounded-xl overflow-hidden shadow-sm`}>
        <div className={`${statusConfig.bg} p-5`}>
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl ${statusConfig.bg} border ${statusConfig.border} flex items-center justify-center`}>
              <StatusIcon className={`w-7 h-7 ${statusConfig.text}`} />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-foreground">{results.location}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Lat: {results.coordinates.lat}, Lng: {results.coordinates.lng}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${statusConfig.badge}`}>
                  <StatusIcon className="w-3 h-3" />
                  {results.status} estimated risk
                </span>
              </div>
              <p className="mt-2 text-sm text-foreground">{results.reason}</p>
              {results.status === 'Low' && <p className="text-sm text-muted-foreground">Low estimated risk. This is not a test of your water.</p>}
            </div>
          </div>
        </div>
      </Card>

      {/* Parameters Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {params.map((param, index) => (
          <Card key={index} className="bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:border-primary/20 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-8 h-8 rounded-lg ${param.bg} flex items-center justify-center`}>
                  <param.icon className={`w-4 h-4 ${param.color}`} />
                </div>
              </div>
              <div className="text-xl font-semibold text-foreground">{param.value}<span className="text-xs text-muted-foreground font-medium ml-0.5">{param.unit}</span></div>
              <div className="text-xs text-muted-foreground font-medium mt-0.5">{param.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recommendations */}
      <Card className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <CardHeader className="border-b border-border/60 bg-secondary/30 py-4 px-5">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold text-foreground">Recommendations</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <div className="space-y-2.5">
            {recommendations.map((rec: string, index: number) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-xl bg-secondary/30 border border-border/30">
                {results.status === 'Low'
                  ? <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                  : <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />}
                <span className="text-sm text-foreground">{rec}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
