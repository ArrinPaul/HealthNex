"use client";

import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { 
  BookOpen, 
  FileText, 
  Droplet, 
  AlertTriangle, 
  ShieldCheck, 
  Brain, 
  PlayCircle, 
  ArrowRight,
  Video,
  Award,
  CheckCircle2,
  HelpCircle,
  X,
  BookOpen as BookOpenIcon
} from 'lucide-react';
import { toast } from 'sonner';

interface Module {
  id: string;
  title: string;
  type: string;
  duration: string;
  desc: string;
  icon: any;
  color: string;
  videoUrl: string;
  manualText: string;
  quiz: {
    question: string;
    options: string[];
    correct: string;
  };
}

// Simple bold tag parser: **text** -> <strong>text</strong>
const parseBoldText = (text: string) => {
  const parts = text.split('**');
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return <strong key={index} className="text-foreground font-semibold">{part}</strong>;
    }
    return part;
  });
};

// Line-by-line markdown parser
const renderManualText = (text: string) => {
  const lines = text.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let currentListItems: React.ReactNode[] = [];
  let listKey = 0;

  const pushCurrentList = () => {
    if (currentListItems.length > 0) {
      renderedElements.push(
        <ul key={`list-${listKey++}`} className="list-disc list-inside pl-4 space-y-1.5 text-muted-foreground my-2.5 font-medium">
          {currentListItems}
        </ul>
      );
      currentListItems = [];
    }
  };

  lines.forEach((line, index) => {
    const trimmedLine = line.trim();
    if (!trimmedLine) {
      pushCurrentList();
      return;
    }

    if (trimmedLine.startsWith('### ')) {
      pushCurrentList();
      renderedElements.push(
        <h3 key={index} className="text-sm font-semibold text-primary pt-3.5 pb-1 border-b border-border/30 mb-2">
          {trimmedLine.replace('### ', '')}
        </h3>
      );
    } else if (trimmedLine.startsWith('#### ')) {
      pushCurrentList();
      renderedElements.push(
        <h4 key={index} className="text-xs font-semibold text-foreground pt-3 pb-1 ">
          {trimmedLine.replace('#### ', '')}
        </h4>
      );
    } else if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
      const cleanLine = trimmedLine.replace(/^[\*\-]\s*/, '');
      currentListItems.push(
        <li key={index} className="leading-relaxed">
          {parseBoldText(cleanLine)}
        </li>
      );
    } else {
      pushCurrentList();
      renderedElements.push(
        <p key={index} className="text-muted-foreground font-medium leading-relaxed my-2">
          {parseBoldText(trimmedLine)}
        </p>
      );
    }
  });

  pushCurrentList();
  return renderedElements;
};

export default function EducationHubPage() {
  const { token, user } = useAuth();
  const { t } = useTranslation();
  const trackUsage = useMutation(api.usage.trackUsage as any);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [completedModules, setCompletedModules] = useState<string[]>([]);
  // shortcut: lesson progress lives in this browser only, move to the server (Convex) so it follows the user across devices.
  const progressKey = user?.id ? `healthnex:lessons:${user.id}` : null;
  useEffect(() => {
    if (!progressKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || '[]');
      if (Array.isArray(saved)) setCompletedModules(saved.filter((x): x is string => typeof x === 'string'));
    } catch { /* unreadable progress: start again */ }
  }, [progressKey]);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizError, setQuizError] = useState(false);
  const [activeTab, setActiveTab] = useState<'video' | 'text'>('video');
  const [videoError, setVideoError] = useState(false);
  const videoTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (selectedModule && activeTab === 'video') {
      setVideoError(false);
      videoTimerRef.current = setTimeout(() => {
        setVideoError(true);
      }, 8000);
    }
    return () => {
      if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
    };
  }, [selectedModule, activeTab]);

  const modules: Module[] = [
    { 
      id: 'water_contamination',
      title: 'Identifying Water Contamination', 
      type: 'Video + Guide', 
      duration: '12 min', 
      desc: 'Signs that a water source may be unsafe: colour, smell, taste and test results.', 
      icon: Droplet, 
      color: 'text-sky-400',
      videoUrl: 'https://www.youtube-nocookie.com/embed/9iZIjfZ0rhU',
      manualText: `### Water Contamination Guidelines

This training module details the methods required to check local drinking water safety in rural and high-risk areas.

#### 1. Physical Indicators
* **Turbidity (Cloudiness):** Suspended silt and organic particles block light transmission. WHO advises that drinking water is ideally **below 1 NTU** so that disinfection works well; **below 5 NTU** is the usual upper limit for water people will accept. Cloudy water can hide germs and make chlorine work less well.
* **Odor Verification:** Earthy or fecal odors indicate high bacterial activity. A rotten egg smell can mean hydrogen sulfide in the water.
* **Coloration Tints:** Reddish-brown color indicates metallic iron rust, while green hints at cyanobacteria (algae blooms).

#### 2. Chemical potability metrics
* **pH Range:** Potable drinking water must maintain a pH **between 6.5 and 8.5**. Severe shifts indicate chemical runoff or acid rain infiltration.
* **Chlorine Residuals:** For post-outbreak disinfection, free chlorine should be at least **0.2 mg/L** at the point where people collect the water (WHO guidance).

#### 3. Immediate Countermeasures
* Deploy activated carbon or cloth filters for preliminary filtration.
* Distribute sodium hypochlorite (chlorine) tablets to all affected households.
* Advise boiling: bring water to a rolling boil, then let it cool in a clean, covered container.`,
      quiz: {
        question: "Below what turbidity should drinking water ideally be, so that disinfection works well (WHO)?",
        options: ["1 NTU", "5 NTU", "12 NTU", "25 NTU"],
        correct: "1 NTU"
      }
    },
    { 
      id: 'health_reporting',
      title: 'Writing a case report', 
      type: 'Interactive Guide', 
      duration: '15 min', 
      desc: 'How to write a clear report so health officials can act on it quickly.', 
      icon: FileText, 
      color: 'text-primary',
      videoUrl: 'https://www.youtube-nocookie.com/embed/7jHcXPRlN1w',
      manualText: `### Outbreak Documentation Standards

Accurate reporting is key to triggering early warnings and mobilizing relief. Follow these documentation standards.

#### 1. Location Data
* Report the place as precisely as you can. Add GPS coordinates when your device can give them: wrong coordinates can send help to the wrong place.
* Clearly specify state and district divisions to ensure administrative compliance.

#### 2. Clinical Profiling
* Group cases by disease symptoms. E.g., record:
  * Watery stool, dehydration, and vomiting under **Waterborne Enteric (Cholera)**.
  * Sudden high fever, rashes, and back headache under **Vector-Borne (Dengue/Malaria)**.
* Record both **Suspected Cases** and **Confirmed Cases** (confirmed by laboratory tests).

#### 3. Urgency Classification
* **Critical:** Documented deaths, rapidly escalating caseloads, or contamination of the municipal water grid.
* **High:** Multi-family cluster reports with high fever symptoms.
* **Medium/Low:** Isolated, seasonal illness reports.`,
      quiz: {
        question: "Which location details help officials most when you report an outbreak?",
        options: ["Only the central hospital address", "State and district, plus GPS coordinates if you can", "Only the IP address of the reporter", "No location is needed"],
        correct: "State and district, plus GPS coordinates if you can"
      }
    },
    { 
      id: 'understanding_insights',
      title: 'Reading AI health warnings', 
      type: 'Visual Manual', 
      duration: '20 min', 
      desc: 'How to read a forecast: the risk level, when it may peak, and what drives it.', 
      icon: Brain, 
      color: 'text-violet-500',
      videoUrl: 'https://www.youtube-nocookie.com/embed/oQ8LgZdOPCI', // video id not verified against this lesson's topic; replace with a video on reading forecasts
      manualText: `### Reading ML Outbreak Forecasts

HealthNex incorporates machine learning models to analyze climate data and historical trends. Understanding these predictions helps target resources.

#### 1. Outbreak Probability
* Represents the percentage likelihood of an epidemic surge in the upcoming weeks.
* **HealthNex suggested action levels** (a local guide used by this app, not a WHO or national protocol):
  * **Under 40% (Low Risk):** Maintain routine community sanitation.
  * **40% - 70% (Medium Risk):** Share prevention advice, check bed nets are in use, and make sure ORS is available at health points for anyone with diarrhoea.
  * **Above 70% (High/Critical):** Disinfect major water wells, schedule anti-larval spraying, and notify emergency response teams.

#### 2. Estimated Peak Window
* Indicates the timeframe (e.g. 2-4 weeks) during which clinical case metrics are forecasted to reach maximum intensity.
* Plan medicine supply stockpiling to conclude *prior* to this window.

#### 3. Factor Diagnostics
* Analyzes environmental variables (e.g. Sanitation Coverage, Population Density, Stagnant Rainfall).
* Identifies the primary driver (e.g. compromised sewers) so municipal interventions are targeted correctly.`,
      quiz: {
        question: "Under the HealthNex suggested action levels, what is advised when the forecast probability is above 70%?",
        options: [
          "Continue routine monthly checkups only",
          "Immediately disinfect major wells and activate medical squads",
          "Clear the cache and restart the monitoring system",
          "Wait for the peak incident window to conclude"
        ],
        correct: "Immediately disinfect major wells and activate medical squads"
      }
    },
    { 
      id: 'emergency_response',
      title: 'Responding to an outbreak', 
      type: 'Reading guide', 
      duration: '10 min', 
      desc: 'What to do first: keep people apart, clean water sources, and alert the district.', 
      icon: AlertTriangle, 
      color: 'text-rose-500',
      videoUrl: 'https://www.youtube-nocookie.com/embed/Xt9xzg20S0c', // CDC NERD Academy Outbreak Investigation
      manualText: `### Outbreak Containment Guidelines

When a vector-borne or waterborne outbreak is confirmed in your district, execute these containment protocols immediately.

#### Step 1: Source Isolation
* Cut off public access to suspected water sources. Mark the site with hazard warnings.
* Set up temporary chlorinated water distribution hubs for the community.

#### Step 2: Care for patients
* Send suspected cholera cases to a cholera treatment centre or the nearest health facility, and start rehydration (ORS, or drip if severely dehydrated) straight away.
* Keep people with diarrhoea apart from others where possible, and wash hands and disinfect soiled items to stop the spread.
* Provide healthcare workers with protective gear, and enforce strict disinfection of medical waste.

#### Step 3: Broadcast Advisory Warnings
* Dispatch a high-severity alert via the Broadcast Center to notify all surrounding districts.
* Outline symptoms, specify affected containment coordinates, and share disinfection instructions.

#### Step 4: Vector Sanitation Campaigns
* Treat or drain standing water near confirmed vector-borne cases, as advised by your district vector control officer.
* In malaria areas, make sure households have insecticide-treated mosquito nets and use them.`,
      quiz: {
        question: "What is the immediate primary step when an outbreak is suspected in a village?",
        options: [
          "Order vaccine imports from global centers",
          "Tell the district health officer and stop people using the suspected water source",
          "Publish a statistical trend chart",
          "Conduct a census of the local population density"
        ],
        correct: "Tell the district health officer and stop people using the suspected water source"
      }
    }
  ];

  const handleStartModule = (mod: Module) => {
    setSelectedModule(mod);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizError(false);
    setActiveTab('video');
    setVideoError(false);
    toast.info(`Started Course: ${mod.title}`);
  };

  const navigateModule = (direction: 'prev' | 'next') => {
    if (!selectedModule) return;
    const currentIndex = modules.findIndex(m => m.id === selectedModule.id);
    const newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (newIndex >= 0 && newIndex < modules.length) {
      handleStartModule(modules[newIndex]);
    }
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModule || !quizAnswer) return;

    if (quizAnswer === selectedModule.quiz.correct) {
      setQuizSubmitted(true);
      setQuizError(false);
      toast.success("Validation Succeeded!", { description: "Checkpoint cleared. Course badge unlocked!" });
      if (!completedModules.includes(selectedModule.id)) {
        const next = [...completedModules, selectedModule.id];
        setCompletedModules(next);
        if (progressKey) {
          try { localStorage.setItem(progressKey, JSON.stringify(next)); } catch { /* storage full or blocked */ }
        }
      }
      if (token) trackUsage({ token, feature: 'education_module', status: 'success' }).catch(() => {});
    } else {
      setQuizError(true);
      toast.error("Validation Failed", { description: "Incorrect response. Review the course material and try again." });
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex flex-col gap-6 text-left">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t('nav_learn')}</h1>
            <p className="text-sm text-muted-foreground mt-1">Short lessons and quick checks on spotting and preventing disease.</p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">{completedModules.length} of {modules.length} lessons completed</p>
        </header>

        <ul className="divide-y border-y">
          {modules.map((m) => {
            const isCompleted = completedModules.includes(m.id);
            return (
              <li key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-medium">{m.title}</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">{m.desc}</p>
                  <p className="text-sm text-muted-foreground mt-1">{m.type} · {m.duration}{isCompleted && <span className="text-success"> · Completed</span>}</p>
                </div>
                <Button variant={isCompleted ? 'outline' : 'default'} size="sm" className="shrink-0 self-start sm:self-center" onClick={() => handleStartModule(m)}>
                  {isCompleted ? 'Review lesson' : 'Start lesson'}
                </Button>
              </li>
            );
          })}
        </ul>

        {/* Interactive Lesson Overlay Modal */}
        <Dialog open={!!selectedModule} onOpenChange={(open) => { if (!open) setSelectedModule(null); }}>
          {selectedModule && (
              <DialogContent showCloseButton={false} className="bg-card border border-border rounded-3xl w-full max-w-4xl sm:max-w-4xl max-h-[85vh] overflow-hidden flex flex-col gap-0 p-0 shadow-2xl relative text-left">
                <DialogDescription className="sr-only">Lesson: {selectedModule.title}</DialogDescription>
                {/* Modal Close Button */}
                <button
                  onClick={() => setSelectedModule(null)}
                  aria-label="Close lesson"
                  className="absolute top-4 right-4 text-muted-foreground hover:text-foreground p-1 max-md:p-3 rounded-full bg-secondary hover:bg-secondary/80 border border-border transition-all"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Modal Header */}
                <div className="p-5 border-b border-border/40 bg-secondary/20 flex flex-row items-center gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-secondary ${selectedModule.color}`}>
                    <selectedModule.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-base font-semibold text-foreground leading-tight break-words">{selectedModule.title}</DialogTitle>
                    <p className="text-xs text-muted-foreground mt-1 ">{selectedModule.type} • {selectedModule.duration}</p>
                  </div>
                </div>

                {/* Main Content Pane */}
                <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 scrollbar-thin text-xs">
                  {/* Left Column (7 Cols): Video / Text Tabs */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Tab Navigation */}
                    <div className="flex bg-secondary/50 border border-border p-1 rounded-xl w-fit gap-1">
                      <button
                        onClick={() => setActiveTab('video')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
 activeTab === 'video' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
 }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        Video Training
                      </button>
                      <button
                        onClick={() => setActiveTab('text')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
 activeTab === 'text' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
 }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Training Manual
                      </button>
                    </div>

                    {/* Tab Content */}
                    <div className="bg-secondary/20 rounded-2xl border border-border overflow-hidden h-[280px]">
                      {activeTab === 'video' ? (
                        videoError ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center p-6">
                            <Video className="w-10 h-10 text-muted-foreground/50" />
                            <p className="text-sm font-semibold text-foreground">Video Unavailable</p>
                            <p className="text-xs text-muted-foreground max-w-xs">This video could not be loaded. You can watch related content on YouTube or switch to the Training Manual.</p>
                            <div className="flex gap-2 mt-2">
                              <Button
                                onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(selectedModule.title + ' public health training')}`, '_blank')}
                                variant="outline"
                                className="h-8 rounded-lg text-xs font-semibold border-border gap-1.5"
                              >
                                <Video className="w-3.5 h-3.5" />
                                Watch on YouTube
                              </Button>
                              <Button
                                onClick={() => setActiveTab('text')}
                                variant="outline"
                                className="h-8 rounded-lg text-xs font-semibold border-border gap-1.5"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                Training Manual
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <iframe
                            src={selectedModule.videoUrl}
                            title={`${selectedModule.title} (lesson video)`}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            onLoad={() => {
                              if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
                            }}
                            onError={() => setVideoError(true)}
                          />
                        )
                      ) : (
                        <div className="p-5 h-full overflow-y-auto scrollbar-thin text-left leading-relaxed space-y-2 prose prose-invert font-sans">
                          {renderManualText(selectedModule.manualText)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column (5 Cols): Interactive Checkpoint Quiz */}
                  <div className="lg:col-span-5 flex flex-col h-full justify-between">
                    <Card className="border border-border/80 shadow bg-secondary/15 rounded-2xl text-left flex-1 flex flex-col justify-between p-4 min-h-[280px]">
                      <div>
                        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/40">
                          <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                          <h4 className="font-semibold text-xs text-foreground">Checkpoint Validation</h4>
                        </div>

                        <p className="font-semibold text-foreground leading-normal mb-4">{selectedModule.quiz.question}</p>

                        <form onSubmit={handleQuizSubmit} className="space-y-2.5">
                          {selectedModule.quiz.options.map((option, oIdx) => {
                            const isSelected = quizAnswer === option;
                            return (
                              <label
                                key={oIdx}
                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
 isSelected 
 ? 'border-primary bg-primary/5 text-foreground font-semibold shadow-sm' 
 : 'border-border/60 bg-card hover:bg-secondary/40 text-muted-foreground'
 }`}
                              >
                                <input
                                  type="radio"
                                  name="checkpoint-quiz"
                                  value={option}
                                  checked={isSelected}
                                  onChange={() => {
                                    if (!quizSubmitted) {
                                      setQuizAnswer(option);
                                      setQuizError(false);
                                    }
                                  }}
                                  disabled={quizSubmitted}
                                  className="accent-primary w-3.5 h-3.5 shrink-0"
                                />
                                <span className="text-xs leading-normal">{option}</span>
                              </label>
                            );
                          })}
                        </form>
                      </div>

                      {/* Quiz State Outputs & Submission */}
                      <div className="pt-4 mt-4 border-t border-border/30">
                        {quizSubmitted ? (
                          <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 p-3 rounded-xl">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                            <span className="font-semibold">Checkpoint Cleared! You unlocked the course badge.</span>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {quizError && (
                              <div className="flex items-center gap-2 text-rose-400 bg-rose-500/5 border border-rose-500/20 p-2.5 rounded-xl">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>Incorrect answer. Review the manual or video.</span>
                              </div>
                            )}
                            <Button
                              onClick={handleQuizSubmit}
                              disabled={!quizAnswer}
                              className="w-full h-10 rounded-xl text-xs font-semibold bg-primary text-primary-foreground shadow"
                            >
                              Submit Checkpoint Response
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  </div>
                </div>

                {/* Modal Footer */}
                {(() => {
                  const currentIdx = modules.findIndex(m => m.id === selectedModule?.id);
                  const hasPrev = currentIdx > 0;
                  const hasNext = currentIdx < modules.length - 1;
                  return (
                    <div className="p-4 border-t border-border/40 bg-secondary/30 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => navigateModule('prev')}
                          disabled={!hasPrev}
                          variant="outline"
                          className="h-9 px-3 rounded-xl text-xs font-semibold border-border gap-1.5 disabled:opacity-30"
                        >
                          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                          Previous
                        </Button>
                        <Button
                          onClick={() => navigateModule('next')}
                          disabled={!hasNext}
                          variant="outline"
                          className="h-9 px-3 rounded-xl text-xs font-semibold border-border gap-1.5 disabled:opacity-30"
                        >
                          Next
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      <Button
                        onClick={() => setSelectedModule(null)}
                        variant="outline"
                        className="h-9 px-5 rounded-xl text-xs font-semibold border-border"
                      >
                        Close Course Hub
                      </Button>
                    </div>
                  );
                })()}
              </DialogContent>
          )}
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}
