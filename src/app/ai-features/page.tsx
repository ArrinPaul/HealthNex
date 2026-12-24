"use client";

import { isSymptomResult, formatTrendLabel } from '@/lib/symptomResult';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, 
  TrendingUp, 
  Activity, 
  MessageSquare,
  BarChart3,
  Zap,
  Eye,
  MapPin,
  Mic,
  MicOff,
  Shield,
  Book,
  Sparkles,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Droplet,
  Calendar,
  X
} from 'lucide-react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useSettings } from '@/contexts/SettingsContext';
import { isEmergencyText, EMERGENCY_ADVICE } from '@/lib/emergency';
import { buildForecastInput, FORECAST_NOT_ENOUGH, FORECAST_UNAVAILABLE } from '@/lib/forecast';

export default function AIFeaturesPage() {
  const { token } = useAuth();
  const trackUsage = useMutation(api.usage.trackUsage as any);
  const outbreakRows = useQuery(api.diseases.getDiseaseOutbreaks, { limit: 200 });
  const [showEmergency, setShowEmergency] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [forecastNote, setForecastNote] = useState<string | null>(null);
  const [activeProtocol, setActiveProtocol] = useState<'diagnostics' | 'predictive'>('diagnostics');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [isListening, setIsListening] = useState(false);
  const { language } = useSettings();
  
  // Inputs
  const [symptoms, setSymptoms] = useState('');
  const [healthQuery, setHealthQuery] = useState('');
  const [location, setLocation] = useState('');

  // ML Predictor Inputs
  const [popDensity, setPopDensity] = useState(250);
  const [sanitationScore, setSanitationScore] = useState(75);
  const [waterAccess, setWaterAccess] = useState(85);

  // Chat History
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'assistant', text: string, sources?: string[] }>>([
    { sender: 'assistant', text: 'Ask me anything about cholera prevention, water safety, or vector-borne disease control.' }
  ]);

  const startVoiceCapture = () => {
    if (typeof window === 'undefined' || !('webkitSpeechRecognition' in window)) {
      toast.error('Voice Capture Not Supported', { description: 'Your browser does not support the Web Speech API.' });
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = language === 'bn' ? 'bn-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    recognition.continuous = false;
    
    recognition.onstart = () => {
      setIsListening(true);
      toast.info('Listening...', { description: `Listening for symptoms in ${recognition.lang}...` });
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSymptoms(prev => prev ? `${prev}, ${transcript}` : transcript);
      setIsListening(false);
      toast.success('Voice input added.');
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast.error('Voice Capture Failed', { description: 'Could not process audio stream.' });
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const fillSymptomPreset = (presetType: 'waterborne' | 'vector' | 'influenza') => {
    if (presetType === 'waterborne') {
      setSymptoms('severe watery diarrhea, abdominal cramps, dehydration, nausea');
    } else if (presetType === 'vector') {
      setSymptoms('sudden high fever, severe joint pain, muscle aches, back headache, skin rash');
    } else {
      setSymptoms('dry cough, sore throat, running nose, high fever, chest congestion');
    }
    toast.info('Preset symptoms loaded.');
  };

  // AI Symptom Analysis
  const analyzeSymptoms = async () => {
    const list = symptoms.split(',').map(s => s.trim()).filter(Boolean);
    if (list.length === 0) {
      toast.error('Input required', { description: 'Please enter at least one symptom (not just commas).' });
      return;
    }
    setLoading(true);
    setResults(null);
    setAnalysisError(null);
    setShowEmergency(isEmergencyText(list.join(', ')));
    
    try {
      const response = await fetch('/api/ai/analyze-symptoms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          symptoms: list,
          location: location || undefined
        })
      });
      
      const data = await response.json().catch(() => null);
      if (data?.emergency) setShowEmergency(true);
      if (response.ok && !isSymptomResult(data)) {
        setAnalysisError('We could not read the result. Try again.');
      } else if (response.ok) {
        setResults({ type: 'symptoms', data });
        toast.success('Analysis complete.');
      } else {
        // Shown inline (not only in a toast) so the emergency advice stays visible.
        setAnalysisError(response.status === 429 ? 'Too many requests. Please try again in a minute.' : 'The analysis is not available right now. If you feel very unwell, see a doctor or health centre today.');
      }
    } catch (error: any) {
      console.error('Error analyzing symptoms:', error);
      setAnalysisError('The analysis could not be reached. Check your connection. If you feel very unwell, see a doctor or health centre today.');
    } finally {
      setLoading(false);
    }
  };

  // AI Chat Assistant
  const submitHealthQuery = async (queryText?: string) => {
    const textToSubmit = queryText || healthQuery;
    if (!textToSubmit.trim()) return;

    // Add user message to chat
    setChatMessages(prev => [...prev, { sender: 'user', text: textToSubmit }]);
    if (!queryText) setHealthQuery('');
    
    setLoading(true);
    
    try {
      const response = await fetch('/api/ai/health-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: textToSubmit, location })
      });
      
      const data = await response.json();
      if (response.ok) {
        setChatMessages(prev => [...prev, { 
          sender: 'assistant', 
          text: data.answer, 
          sources: data.sources 
        }]);
      } else {
        throw new Error(data.error || 'Query failed');
      }
    } catch (error: any) {
      console.error('Error processing query:', error);
      setChatMessages(prev => [...prev, { 
        sender: 'assistant', 
        text: `Error: ${error.message || 'Failed to connect to health advisory server.'}` 
      }]);
    } finally {
      setLoading(false);
    }
  };

  // ML Outbreak Prediction
  const runOutbreakPrediction = async () => {
    setLoading(true);
    setResults(null);
    
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          populationDensity: popDensity,
          sanitationData: sanitationScore,
          waterAccess: waterAccess
        })
      });
      
      const data = await response.json();
      if (response.ok) {
        setResults({ type: 'outbreak', data });
        toast.success('Epidemiological model simulation complete.');
        if (token) trackUsage({ token, feature: 'outbreak_prediction', status: 'success' }).catch(() => {});
      } else {
        throw new Error(data.error || 'Prediction failed');
      }
    } catch (error: any) {
      console.error('Outbreak prediction failed:', error);
      toast.error('Simulation failed', { description: error.message || 'Service offline.' });
    } finally {
      setLoading(false);
    }
  };

  // ML Health Trends Forecast
  const runHealthForecast = async () => {
    const input = buildForecastInput(outbreakRows as any);
    if (!input) {
      setResults(null);
      setForecastNote(FORECAST_NOT_ENOUGH);
      return;
    }
    setForecastNote(null);
    setLoading(true);
    setResults(null);

    try {
      const response = await fetch('/api/health-forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ healthData: input.healthData })
      });

      const data = await response.json();
      if (response.ok) {
        setResults({ type: 'forecast', data, totalCases: input.totalCases });
        toast.success('Community health trend forecast updated.');
        if (token) trackUsage({ token, feature: 'health_forecast', status: 'success' }).catch(() => {});
      } else {
        throw new Error('forecast');
      }
    } catch (error: any) {
      console.error('Forecasting failed:', error);
      setForecastNote(FORECAST_UNAVAILABLE);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="flex flex-col gap-6 animate-in fade-in duration-500 relative">
        <header className="space-y-4 pb-4 border-b">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Trends and forecasts</h1>
            <p className="text-sm text-muted-foreground mt-1">Check symptoms against known diseases, or forecast how a disease may spread.</p>
          </div>
          <div className="flex gap-2" role="group" aria-label="Tool">
            <Button size="sm" variant={activeProtocol === 'diagnostics' ? 'default' : 'outline'} aria-pressed={activeProtocol === 'diagnostics'} onClick={() => { setActiveProtocol('diagnostics'); setResults(null); }}>
              <Activity className="w-4 h-4" /> Symptom analysis
            </Button>
            <Button size="sm" variant={activeProtocol === 'predictive' ? 'default' : 'outline'} aria-pressed={activeProtocol === 'predictive'} onClick={() => { setActiveProtocol('predictive'); setResults(null); }}>
              <TrendingUp className="w-4 h-4" /> Spread forecast
            </Button>
          </div>
        </header>

        {/* Protocol Panels */}
        <AnimatePresence mode="wait">
          {activeProtocol === 'diagnostics' ? (
            /* AI DIAGNOSTICS SUITE */
            <motion.div
              key="diagnostics"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left Column (8 Cols): Diagnostic Tools */}
              <div className="lg:col-span-12 space-y-6 max-w-3xl">
                {/* Symptom Ingestion Center */}
                <Card className="bg-card border border-border shadow-sm rounded-xl overflow-hidden text-left">
                  <CardHeader className="border-b border-border bg-secondary/30 py-4 px-5">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-primary" /> Symptom Checker
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                    {/* Presets Row */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-muted-foreground block">Common examples</span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => fillSymptomPreset('waterborne')}
                          className="px-2.5 py-1 text-xs font-semibold border border-border hover:border-primary/40 bg-secondary/40 hover:bg-primary/5 text-muted-foreground hover:text-primary rounded-lg transition-colors"
                        >
                          Waterborne
                        </button>
                        <button
                          onClick={() => fillSymptomPreset('vector')}
                          className="px-2.5 py-1 text-xs font-semibold border border-border hover:border-primary/40 bg-secondary/40 hover:bg-primary/5 text-muted-foreground hover:text-primary rounded-lg transition-colors"
                        >
                          Mosquito-borne
                        </button>
                        <button
                          onClick={() => fillSymptomPreset('influenza')}
                          className="px-2.5 py-1 text-xs font-semibold border border-border hover:border-primary/40 bg-secondary/40 hover:bg-primary/5 text-muted-foreground hover:text-primary rounded-lg transition-colors"
                        >
                          Flu-like
                        </button>
                      </div>
                    </div>

                    {/* Symptoms Field */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label htmlFor="symptoms" className="text-xs font-semibold text-muted-foreground">Symptoms, separated by commas</Label>
                        <Button
                          onClick={startVoiceCapture}
                          disabled={isListening}
                          variant="outline"
                          className={`h-7 px-3 text-xs font-semibold rounded-lg border-border hover:bg-secondary gap-1.5 ${
 isListening ? 'border-rose-500 text-rose-500 bg-rose-500/5 ' : 'text-foreground'
 }`}
                        >
                          {isListening ? <MicOff className="w-3 h-3 text-rose-500" /> : <Mic className="w-3 h-3 text-primary" />}
                          {isListening ? 'Listening…' : 'Speak instead'}
                        </Button>
                      </div>
                      <Textarea
                        id="symptoms"
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        placeholder="Describe observed symptoms (e.g. high fever, severe watery stool, cramps, chills)..."
                        className="min-h-[100px] rounded-lg bg-secondary/30 border-border p-3 text-sm placeholder:text-muted-foreground resize-none text-foreground focus:ring-1 focus:ring-primary focus:border-primary focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Optional Location */}
                      <div className="space-y-1.5">
                        <Label htmlFor="symptom-loc" className="text-xs font-semibold text-muted-foreground">District (optional)</Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                          <Input
                            id="symptom-loc"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="e.g. Kozhikode, Kerala"
                            className="pl-9 rounded-lg bg-secondary/30 border-border text-xs focus:ring-1 focus:ring-primary text-foreground"
                          />
                        </div>
                      </div>

                      {/* Run diagnostics button */}
                      <div className="flex items-end">
                        <Button
                          onClick={analyzeSymptoms}
                          disabled={loading || !symptoms.trim()}
                          className="w-full h-9 rounded-lg text-xs font-semibold bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          {loading ? 'Analysing…' : 'Analyse symptoms'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {showEmergency && (
                  <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                    {EMERGENCY_ADVICE}
                  </div>
                )}
                {analysisError && (
                  <div role="alert" className="rounded-xl border border-border bg-secondary/30 p-4 text-sm text-foreground">{analysisError}</div>
                )}

                {/* Intelligence Output Results Drawer */}
                <AnimatePresence mode="wait">
                  {results && results.type === 'symptoms' && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <Card className="bg-card border border-border shadow-sm rounded-xl overflow-hidden text-left">
                        <CardHeader className="border-b border-border bg-primary/5 py-4 px-5 flex flex-row items-center justify-between">
                          <CardTitle className="text-sm font-semibold text-primary flex items-center gap-2.5">
                            <Eye className="w-4 h-4" /> Result
                          </CardTitle>
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border leading-normal ${
 results.data.urgency === 'high' ? 'bg-rose-500/10 border-rose-500/30 text-rose-500' :
 results.data.urgency === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' :
 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
 }`}>
                            {results.data.urgency} urgency
                          </span>
                        </CardHeader>
                        <CardContent className="p-5 space-y-4 text-xs">
                          {/* Diagnostic Summary */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 bg-secondary/30 border border-border rounded-xl p-4">
                              <span className="text-xs text-muted-foreground block font-semibold mb-1">Analysis</span>
                              <p className="text-foreground leading-relaxed font-semibold">{results.data.analysis}</p>
                            </div>
                            <div className="bg-secondary/30 border border-border rounded-xl p-4">
                              <span className="text-xs text-muted-foreground block font-semibold mb-1">Possible conditions to ask a doctor about</span>
                              {Array.isArray(results.data.possibleConditions) && results.data.possibleConditions.length > 0 ? (
                                <ul className="list-disc pl-4 font-semibold text-foreground text-sm space-y-0.5">
                                  {results.data.possibleConditions.map((c: string, i: number) => <li key={i}>{c}</li>)}
                                </ul>
                              ) : (
                                <span className="font-semibold text-foreground text-sm">Nothing specific to suggest</span>
                              )}
                              <p className="text-xs text-muted-foreground mt-2">This is not a diagnosis.</p>
                            </div>
                          </div>

                          {/* Action recommendations */}
                          <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 space-y-2.5">
                            <span className="text-xs text-primary block font-semibold flex items-center gap-1.5">
                              <Shield className="w-3.5 h-3.5" /> Recommended Actions
                            </span>
                            <ul className="space-y-1.5 text-foreground font-medium pl-1">
                              {(results.data.recommendations ?? []).map((rec: string, idx: number) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <ChevronRight className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                  <span>{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Disclaimer */}
                          <div className="text-xs text-muted-foreground/80 font-mono flex gap-1.5 p-2 bg-secondary/15 rounded border border-border/30">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <span>{results.data.disclaimer}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </motion.div>
          ) : (
            /* ML PREDICTIVE ENGINES */
            <motion.div
              key="predictive"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left Column (5 Cols): ML Inputs */}
              <div className="lg:col-span-5 space-y-6 text-left">
                <Card className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
                  <CardHeader className="border-b border-border bg-secondary/30 py-4 px-5">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2.5">
                      <Sliders className="w-4 h-4 text-primary" /> Simulation Parameters
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                    {/* Slider 1: Pop Density */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground ">
                        <span>Population Density</span>
                        <span className="font-mono text-foreground">{popDensity} per km²</span>
                      </div>
                      <input
                        type="range"
                        min="50"
                        max="1000"
                        step="10"
                        value={popDensity}
                        onChange={(e) => setPopDensity(Number(e.target.value))}
                        className="w-full accent-primary h-1 bg-secondary rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* Slider 2: Sanitation */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground ">
                        <span>Sanitation Infrastructure Index</span>
                        <span className="font-mono text-foreground">{sanitationScore}% coverage</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={sanitationScore}
                        onChange={(e) => setSanitationScore(Number(e.target.value))}
                        className="w-full accent-primary h-1 bg-secondary rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* Slider 3: Clean Water Access */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground ">
                        <span>Potable Water Safety Access</span>
                        <span className="font-mono text-foreground">{waterAccess}% compliance</span>
                      </div>
                      <input
                        type="range"
                        min="20"
                        max="100"
                        step="5"
                        value={waterAccess}
                        onChange={(e) => setWaterAccess(Number(e.target.value))}
                        className="w-full accent-primary h-1 bg-secondary rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* Simulation buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <Button
                        onClick={runOutbreakPrediction}
                        disabled={loading}
                        className="h-10 rounded-lg text-xs font-semibold bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Run Predictor
                      </Button>
                      <Button
                        onClick={runHealthForecast}
                        disabled={loading}
                        variant="outline"
                        className="h-10 rounded-lg text-xs font-semibold border-border hover:bg-secondary text-foreground flex items-center justify-center gap-2"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />
                        Generate Forecast
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {forecastNote && (
                  <p role="alert" className="text-sm text-foreground rounded-xl border border-border bg-secondary/30 p-4">{forecastNote}</p>
                )}
              </div>

              {/* Right Column (7 Cols): Outbreak Outputs */}
              <div className="lg:col-span-7 text-left">
                <AnimatePresence mode="wait">
                  {results ? (
                    <motion.div
                      key={results.type}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                    >
                      {results.type === 'outbreak' && (
                        /* Prediction Output */
                        <Card className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
                          <CardHeader className="border-b border-border/40 bg-secondary/30 py-4 px-5 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2.5">
                              <Eye className="w-4 h-4 text-primary" /> Outbreak Risk Assessment
                            </CardTitle>
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border leading-normal ${
 results.data.severity === 'high' || results.data.severity === 'critical' ? 'bg-red-500/10 border-red-500/30 text-red-500' :
 results.data.severity === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' :
 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
 }`}>
                              {results.data.severity} Risk
                            </span>
                          </CardHeader>
                          <CardContent className="p-5 space-y-4 text-xs">
                            {/* Probability & Peak Window Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-secondary/35 border border-border/60 rounded-xl p-4 flex flex-col items-center justify-center min-h-[110px]">
                                <span className="text-xs text-muted-foreground font-semibold mb-2">Outbreak Probability</span>
                                <div className="relative flex items-center justify-center">
                                  {/* Simple Ring Visualizer */}
                                  <svg className="w-16 h-16" viewBox="0 0 80 80">
                                    <circle className="text-secondary/20" strokeWidth="6" stroke="currentColor" fill="transparent" r="32" cx="40" cy="40" />
                                    <circle className="text-primary" strokeWidth="6" strokeDasharray="201" strokeDashoffset={201 - (201 * results.data.probability) / 100} strokeLinecap="round" stroke="currentColor" fill="transparent" r="32" cx="40" cy="40" />
                                  </svg>
                                  <span className="absolute font-mono font-semibold text-sm text-foreground">{results.data.probability}%</span>
                                </div>
                              </div>

                              <div className="bg-secondary/30 border border-border/60 rounded-xl p-4 flex flex-col justify-between min-h-[110px]">
                                <div>
                                  <span className="text-xs text-muted-foreground block font-semibold mb-1">Peak Incident Window</span>
                                  <span className="font-semibold text-foreground text-sm flex items-center gap-1.5 mt-1">
                                    <Calendar className="w-4 h-4 text-primary" /> {results.data.peakWindow ?? 'Not available'}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground leading-normal mt-2 block font-mono">Calculated using historic outbreak timelines.</span>
                              </div>
                            </div>

                            {/* Factor Diagnostics (Full Width) */}
                            <div className="bg-secondary/30 border border-border/60 rounded-xl p-4">
                              <span className="text-xs text-muted-foreground block font-semibold mb-2">Factor Diagnostics</span>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs font-semibold">
                                {Object.entries(results.data.factors || {}).map(([factor, val]: [string, any]) => (
                                  <div key={factor} className="p-2.5 rounded-lg bg-secondary/50 border border-border/40 flex flex-col justify-between">
                                    <span className="text-muted-foreground truncate mb-1">{factor}</span>
                                    <span className="text-foreground text-xs font-semibold">{val}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Recommendations */}
                            <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 space-y-2.5">
                              <span className="text-xs text-primary block font-semibold flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5" /> Recommended Early Actions
                              </span>
                              <ul className="space-y-1.5 text-foreground font-medium pl-1">
                                {(results.data.recommendations ?? []).map((rec: string, idx: number) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <ChevronRight className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                    <span>{rec}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {results.type === 'forecast' && (
                        /* Forecast Output */
                        <Card className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
                          <CardHeader className="border-b border-border bg-secondary/30 py-4 px-5">
                            <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2.5">
                              <BarChart3 className="w-4 h-4 text-primary" /> Spread forecast
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-5 space-y-4 text-xs">
                            <p className="text-xs text-muted-foreground">Based on {results.totalCases} reported cases in the last 30 days</p>
                            <div className="p-4 bg-secondary/30 border border-border/60 rounded-xl">
                              <span className="text-xs text-muted-foreground block font-semibold mb-1">Forecast Synthesis</span>
                              <p className="text-foreground leading-relaxed font-semibold">{results.data.forecastSummary}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* High Risk Communities */}
                              <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4">
                                <span className="text-xs text-rose-500 block font-semibold mb-2 flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> High-Risk Areas
                                </span>
                                {(results.data.highRiskAreas ?? []).length === 0 ? (
                                  <span className=" text-muted-foreground">No critical risk sectors flagged.</span>
                                ) : (
                                  <div className="flex flex-wrap gap-1.5">
                                    {(results.data.highRiskAreas ?? []).map((area: string, idx: number) => (
                                      <Badge key={idx} className="bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded px-2 text-xs font-semibold">
                                        {area}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Predicted Trend Numbers */}
                              <div className="bg-secondary/30 border border-border/60 rounded-xl p-4">
                                <span className="text-xs text-muted-foreground block font-semibold mb-2">Projected Trend</span>
                                <div className="space-y-1.5 font-mono text-xs font-semibold">
                                  {(results.data.trends ?? []).map((t: any, idx: number) => (
                                    <div key={idx} className="flex justify-between items-center py-0.5 border-b border-border/20">
                                      <span className="text-muted-foreground">{formatTrendLabel(t.month)}</span>
                                      <span className="text-primary">{t.predictedIncidents} estimated cases</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </motion.div>
                  ) : (
                    /* Default Placeholder */
                    <div className="border border-dashed border-border rounded-xl h-[300px] flex flex-col items-center justify-center text-muted-foreground text-xs p-6 bg-secondary/10">
                      <Brain className="w-8 h-8 text-muted-foreground/50 mb-3" />
                      <p className="font-semibold text-xs text-muted-foreground">Outbreak Simulator</p>
                      <p className="text-xs text-muted-foreground/60 text-center max-w-[280px] mt-1">Adjust the sliders and run the outbreak predictor or forecast engine to see simulated risk alerts.</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ProtectedRoute>
  );
}
