'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';

import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface TourStep {
  target: string;
  title: string;
  description: string;
}

interface OnboardingTourProps {
  steps: TourStep[];
  onComplete?: () => void;
  storageKey?: string;
}

function useTour(
  steps: TourStep[],
  storageKey: string,
  onComplete?: () => void,
): {
  active: boolean;
  currentStep: number;
  spotlightRect: DOMRect | null;
  step: TourStep | undefined;
  isLast: boolean;
  finish: () => void;
  handleNext: () => void;
  handlePrev: () => void;
} {
  const [active, setActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!localStorage.getItem(storageKey)) {
      setActive(true);
    }
  }, [storageKey]);
  const updateSpotlight = useCallback(() => {
    const step = steps[currentStep];
    if (!active || !step) {
      return;
    }
    const el = document.querySelector(step.target);
    if (!el) {
      if (currentStep < steps.length - 1) {
        setCurrentStep((s) => s + 1);
      } else {
        localStorage.setItem(storageKey, 'true');
        setActive(false);
        onComplete?.();
      }
      return;
    }
    setSpotlightRect(el.getBoundingClientRect());
  }, [active, currentStep, steps, storageKey, onComplete]);
  useEffect(() => {
    updateSpotlight();
    window.addEventListener('resize', updateSpotlight);
    return (): void => {
      window.removeEventListener('resize', updateSpotlight);
    };
  }, [updateSpotlight]);
  function finish(): void {
    localStorage.setItem(storageKey, 'true');
    setActive(false);
    onComplete?.();
  }
  function handleNext(): void {
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      finish();
    }
  }
  function handlePrev(): void {
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
    }
  }
  return {
    active,
    currentStep,
    spotlightRect,
    step: steps[currentStep],
    isLast: currentStep === steps.length - 1,
    finish,
    handleNext,
    handlePrev,
  };
}

export function OnboardingTour({
  steps,
  onComplete,
  storageKey = 'onboarding-tour-done',
}: OnboardingTourProps): ReactElement | null {
  const t = useTour(steps, storageKey, onComplete);
  if (!t.active || steps.length === 0 || !t.step) {
    return null;
  }
  return (
    <TourOverlay
      spotlightRect={t.spotlightRect}
      step={t.step}
      currentStep={t.currentStep}
      totalSteps={steps.length}
      isLast={t.isLast}
      onFinish={t.finish}
      onNext={t.handleNext}
      onPrev={t.handlePrev}
    />
  );
}

interface TourOverlayProps {
  spotlightRect: DOMRect | null;
  step: TourStep;
  currentStep: number;
  totalSteps: number;
  isLast: boolean;
  onFinish: () => void;
  onNext: () => void;
  onPrev: () => void;
}

const CENTERED_STYLE = { top: '50%' as const, left: '50%' as const, transform: 'translate(-50%, -50%)' };

function buildTooltipStyle(rect: DOMRect | null): React.CSSProperties {
  if (!rect) {
    return CENTERED_STYLE;
  }
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const tooltipH = 200;
  const tooltipW = 320;
  const fitsBelow = rect.bottom + 16 + tooltipH <= vh;
  const fitsAbove = rect.top - tooltipH - 16 >= 0;
  const tooLarge = rect.width > vw * 0.7 || rect.height > vh * 0.6;
  if (tooLarge || (!fitsBelow && !fitsAbove)) {
    return CENTERED_STYLE;
  }
  const top = fitsBelow ? rect.bottom + 16 : rect.top - tooltipH - 16;
  const left = Math.min(Math.max(16, rect.left), vw - tooltipW - 16);
  return { top, left };
}

function TourOverlay(p: TourOverlayProps): ReactElement {
  const tooltipStyle = buildTooltipStyle(p.spotlightRect);
  return (
    <div className="fixed inset-0 z-[200] pointer-events-none">
      {p.spotlightRect ? (
        <OverlayCutout rect={p.spotlightRect} onFinish={p.onFinish} />
      ) : (
        <div className="absolute inset-0 bg-black/50 pointer-events-auto" onClick={p.onFinish} />
      )}
      {p.spotlightRect && <Spotlight rect={p.spotlightRect} />}
      <div className="absolute z-[202] w-80 pointer-events-auto" style={tooltipStyle}>
        <Card className="rounded-2xl shadow-2xl bg-white border border-gray-200">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-2">
              <h4 className="text-sm font-semibold text-gray-800">{p.step.title}</h4>
              <button onClick={p.onFinish} className="text-gray-400 hover:text-gray-600" aria-label="Chiudi tour">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">{p.step.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {p.currentStep + 1} / {p.totalSteps}
              </span>
              <div className="flex gap-2">
                {p.currentStep > 0 && (
                  <Button variant="outline" size="sm" onClick={p.onPrev} className="text-gray-700 border-gray-300">
                    <ChevronLeft className="h-4 w-4" />
                    Indietro
                  </Button>
                )}
                <Button size="sm" onClick={p.onNext} className="bg-primary-500 hover:bg-primary-600 text-white">
                  {p.isLast ? 'Fine' : 'Avanti'}
                  {!p.isLast && <ChevronRight className="h-4 w-4 ml-1" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OverlayCutout({ rect, onFinish }: { rect: DOMRect; onFinish: () => void }): ReactElement {
  const top = Math.max(0, rect.top - 4);
  const bottom = rect.bottom + 4;
  const left = Math.max(0, rect.left - 4);
  const right = rect.right + 4;
  const baseClass = 'absolute bg-black/50 pointer-events-auto';
  return (
    <>
      <div className={baseClass} style={{ top: 0, left: 0, right: 0, height: top }} onClick={onFinish} />
      <div className={baseClass} style={{ top: bottom, left: 0, right: 0, bottom: 0 }} onClick={onFinish} />
      <div className={baseClass} style={{ top, left: 0, width: left, height: bottom - top }} onClick={onFinish} />
      <div className={baseClass} style={{ top, left: right, right: 0, height: bottom - top }} onClick={onFinish} />
    </>
  );
}

function Spotlight({ rect }: { rect: DOMRect }): ReactElement {
  return (
    <div
      className="absolute rounded-lg ring-4 ring-primary-400 bg-transparent z-[201] pointer-events-none"
      style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }}
    />
  );
}
