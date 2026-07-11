'use client';

import { type ReactElement } from 'react';
import { Check } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  ReconciliationMovementDto,
  UnmatchedInvoiceDto,
  OpenRateDto,
  ConfirmMatchLineDto,
  ReconciliationProposalDto,
} from '@civicozero/shared/dto/finance';
import { fmtEUR, SEVERITY_META } from './_lib';
import { ManualMatchPanel } from './_manual-panel';

function proposalLines(proposal: ReconciliationProposalDto): ConfirmMatchLineDto[] {
  return proposal.targets.map((target) => ({
    invoiceId: target.invoiceId,
    rateId: target.rateId,
    amount: target.amount,
  }));
}

function ProposalBlock({
  proposal,
  covered,
  confirming,
  onConfirm,
}: {
  proposal: ReconciliationProposalDto;
  covered: boolean;
  confirming: boolean;
  onConfirm: (matches: ConfirmMatchLineDto[]) => void;
}): ReactElement {
  return (
    <div className="space-y-1 rounded-md border p-2">
      {proposal.targets.map((target, index) => (
        <p key={`${target.invoiceId ?? target.rateId ?? ''}-${String(index)}`} className="text-sm">
          {target.label} <span className="tabular-nums text-muted-foreground">{fmtEUR(target.amount)}</span>
        </p>
      ))}
      <p className="text-xs text-muted-foreground">{proposal.reason}</p>
      {covered && (
        <Button
          size="sm"
          disabled={confirming}
          onClick={() => {
            onConfirm(proposalLines(proposal));
          }}
        >
          <Check className="mr-1 h-3.5 w-3.5" />
          Conferma
        </Button>
      )}
    </div>
  );
}

interface MovementCardProps {
  item: ReconciliationMovementDto;
  expanded: boolean;
  confirming: boolean;
  invoices: UnmatchedInvoiceDto[];
  rates: OpenRateDto[];
  onToggle: () => void;
  onConfirm: (matches: ConfirmMatchLineDto[]) => void;
}

export function MovementCard({
  item,
  expanded,
  confirming,
  invoices,
  rates,
  onToggle,
  onConfirm,
}: MovementCardProps): ReactElement {
  const meta = SEVERITY_META[item.severity];
  const best = item.proposals[0];
  const handleKey = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter' && item.severity === 'green' && best && !confirming) {
      e.preventDefault();
      onConfirm(proposalLines(best));
    }
  };
  return (
    <Card
      tabIndex={0}
      onKeyDown={handleKey}
      className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <CardContent className="p-4">
        <button type="button" className="flex w-full items-start justify-between gap-3 text-left" onClick={onToggle}>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
              <p className="truncate text-sm font-medium">{item.movement.description}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(item.movement.date).toLocaleDateString('it-IT')}
              {item.movement.counterpart && ` · ${item.movement.counterpart}`}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span
              className={`text-sm font-semibold tabular-nums ${item.movement.sign === 'entrata' ? 'text-emerald-600' : 'text-destructive'}`}
            >
              {item.movement.sign === 'entrata' ? '+' : '-'}
              {fmtEUR(item.movement.amount)}
            </span>
            <Badge variant={meta.badge}>{meta.label}</Badge>
          </div>
        </button>
        {expanded && (
          <div className="mt-3 space-y-2">
            {item.proposals.map((proposal, index) => (
              <ProposalBlock
                key={String(index)}
                proposal={proposal}
                covered={proposal.exact}
                confirming={confirming}
                onConfirm={onConfirm}
              />
            ))}
            <ManualMatchPanel
              item={item}
              invoices={invoices}
              rates={rates}
              confirming={confirming}
              onConfirm={onConfirm}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
