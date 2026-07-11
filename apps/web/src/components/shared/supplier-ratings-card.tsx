'use client';

import { type ReactElement, useEffect, useState, useCallback } from 'react';
import { Star, Trash2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { SupplierRatingsResponseDto } from '@civicozero/shared/dto/suppliers';

const SCORES: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

interface SupplierRatingsCardProps {
  supplierId: string;
  showItems?: boolean;
  showOwnVote?: boolean;
}

export function SupplierRatingsCard({
  supplierId,
  showItems = false,
  showOwnVote = true,
}: SupplierRatingsCardProps): ReactElement {
  const [data, setData] = useState<SupplierRatingsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<SupplierRatingsResponseDto>(`/suppliers/${supplierId}/ratings`));
    } catch {}
    setLoading(false);
  }, [supplierId]);

  useEffect(() => {
    void load();
  }, [load]);

  const setVote = async (score: number): Promise<void> => {
    setSubmitting(true);
    try {
      const res = await api<SupplierRatingsResponseDto>(`/suppliers/${supplierId}/ratings/me`, {
        method: 'PATCH',
        body: JSON.stringify({ score }),
      });
      setData(res);
      toast.success('Voto salvato');
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  const removeVote = async (): Promise<void> => {
    setSubmitting(true);
    try {
      const res = await api<SupplierRatingsResponseDto>(`/suppliers/${supplierId}/ratings/me`, {
        method: 'DELETE',
      });
      setData(res);
      toast.success('Voto rimosso');
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Star className="h-4 w-4 text-amber-500" />
          Valutazioni
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <RatingSummary data={data} />
        {showOwnVote && (
          <OwnVote
            data={data}
            submitting={submitting}
            onSetVote={(s) => {
              void setVote(s);
            }}
            onRemoveVote={() => {
              void removeVote();
            }}
          />
        )}
        {showItems && data.items && data.items.length > 0 && <RatingItems items={data.items} />}
      </CardContent>
    </Card>
  );
}

function RatingSummary({ data }: { data: SupplierRatingsResponseDto }): ReactElement {
  const { aggregate } = data;
  if (aggregate.count === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna valutazione ricevuta finora.</p>;
  }
  const dist = aggregate.distribution;
  return (
    <div className="space-y-3">
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold">{aggregate.average.toFixed(2)}</span>
        <span className="text-sm text-muted-foreground">/5</span>
        <span className="ml-2 text-sm text-muted-foreground">su {aggregate.count} voti</span>
      </div>
      <div className="space-y-1">
        {SCORES.slice()
          .reverse()
          .map((score) => {
            const value = dist[String(score) as keyof typeof dist];
            const pct = aggregate.count > 0 ? (value / aggregate.count) * 100 : 0;
            return (
              <div key={score} className="flex items-center gap-2 text-xs">
                <span className="w-4 text-right">{score}</span>
                <Star className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
                <div className="flex-1 h-2 bg-muted rounded">
                  <div className="h-full bg-amber-400 rounded" style={{ width: `${String(pct)}%` }} />
                </div>
                <span className="w-8 text-right text-muted-foreground font-mono">{value}</span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

interface OwnVoteProps {
  data: SupplierRatingsResponseDto;
  submitting: boolean;
  onSetVote: (score: number) => void;
  onRemoveVote: () => void;
}

function OwnVote({ data, submitting, onSetVote, onRemoveVote }: OwnVoteProps): ReactElement {
  if (!data.canVote) {
    return (
      <p className="text-xs text-muted-foreground border-t pt-3">
        Potrai votare questo fornitore dopo che avrà completato almeno una manutenzione nel tuo condominio.
      </p>
    );
  }
  const myScore = data.myScore;
  return (
    <div className="border-t pt-3 space-y-2">
      <p className="text-sm font-medium">{myScore ? 'Il tuo voto' : 'Vota questo fornitore'}</p>
      <div className="flex items-center gap-1">
        {SCORES.map((score) => {
          const filled = myScore !== undefined && score <= myScore;
          return (
            <button
              key={score}
              type="button"
              disabled={submitting}
              onClick={() => {
                onSetVote(score);
              }}
              className="p-1 disabled:opacity-50"
              aria-label={`Vota ${String(score)} su 5`}
            >
              <Star
                className={`h-6 w-6 transition-colors ${filled ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
              />
            </button>
          );
        })}
        {myScore !== undefined && (
          <Button
            variant="ghost"
            size="sm"
            disabled={submitting}
            onClick={onRemoveVote}
            className="ml-2 text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Rimuovi
          </Button>
        )}
      </div>
    </div>
  );
}

function RatingItems({ items }: { items: NonNullable<SupplierRatingsResponseDto['items']> }): ReactElement {
  return (
    <div className="border-t pt-3 space-y-2">
      <p className="text-sm font-medium">Voti ricevuti</p>
      <ul className="divide-y text-sm">
        {items.map((it) => (
          <li key={it.id} className="flex items-center justify-between gap-2 py-2">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{it.userName}</p>
              <p className="text-xs text-muted-foreground">
                <Badge variant="outline" className="mr-1 capitalize">
                  {it.userRole}
                </Badge>
                {new Date(it.updatedAt).toLocaleDateString('it-IT')}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {SCORES.map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${s <= it.score ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
