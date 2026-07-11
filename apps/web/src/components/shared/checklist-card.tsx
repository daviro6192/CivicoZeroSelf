'use client';

import { type ReactElement, useState } from 'react';

import { CheckCircle2, Circle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface ChecklistStep {
  id: string;
  label: string;
  completed?: boolean;
}

function StepItem({ step, onToggle }: { step: ChecklistStep; onToggle: () => void }): ReactElement {
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-3 w-full text-left p-2 rounded-lg hover:bg-gray-50 transition-colors"
      >
        {step.completed ? (
          <CheckCircle2 className="h-5 w-5 text-primary-500 shrink-0" />
        ) : (
          <Circle className="h-5 w-5 text-gray-300 shrink-0" />
        )}
        <span className={cn('text-sm', step.completed ? 'text-gray-400 line-through' : 'text-gray-700')}>
          {step.label}
        </span>
      </button>
    </li>
  );
}

interface ChecklistCardProps {
  title: string;
  steps: ChecklistStep[];
  onStepToggle?: (stepId: string, completed: boolean) => void;
  className?: string;
}

export function ChecklistCard({
  title,
  steps: initialSteps,
  onStepToggle,
  className,
}: ChecklistCardProps): ReactElement {
  const [steps, setSteps] = useState(initialSteps);

  const completedCount = steps.filter((s) => s.completed).length;
  const progress = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  function toggleStep(stepId: string): void {
    setSteps((prev) => prev.map((s) => (s.id === stepId ? { ...s, completed: !s.completed } : s)));
    const step = steps.find((s) => s.id === stepId);
    if (step) {
      onStepToggle?.(stepId, !step.completed);
    }
  }

  return (
    <Card className={cn('rounded-2xl', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold text-gray-800">{title}</CardTitle>
          <span className="text-xs font-medium text-gray-500">
            {completedCount}/{steps.length}
          </span>
        </div>
        {/* Progress bar */}
        <div className="w-full h-2 bg-gray-100 rounded-full mt-2">
          <div
            className="h-2 bg-primary-500 rounded-full transition-all duration-300"
            style={{ width: `${String(progress)}%` }}
          />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <ul className="space-y-2">
          {steps.map((step) => (
            <StepItem
              key={step.id}
              step={step}
              onToggle={() => {
                toggleStep(step.id);
              }}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
