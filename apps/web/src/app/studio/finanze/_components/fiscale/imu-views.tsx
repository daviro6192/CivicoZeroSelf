'use client';

import { type ReactElement } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CommonPropertyResponseDto, ImuUnitShareDto } from '@civicozero/shared/dto/finance';
import { fmtEUR } from './detrazioni-views';

export function PropertyRow({
  property,
  onEdit,
  onDelete,
}: {
  property: CommonPropertyResponseDto;
  onEdit: () => void;
  onDelete: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
      <span className="min-w-0 flex-1">
        {property.description}
        <span className="block text-xs text-muted-foreground">
          cat. {property.categoria} · rendita {fmtEUR(property.rendita)} · possesso {property.possessoPct}% · aliquota{' '}
          {property.aliquota}‰
        </span>
      </span>
      <span className="flex items-center gap-2">
        <span className="text-sm font-medium">{fmtEUR(property.annua)}/anno</span>
        <Button size="sm" variant="ghost" onClick={onEdit} aria-label="Modifica">
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
          aria-label="Elimina"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </span>
    </div>
  );
}

export function InstallmentCard({
  title,
  amount,
  dueDate,
  working,
  onGenerate,
}: {
  title: string;
  amount: number;
  dueDate: string;
  working: boolean;
  onGenerate: () => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-2xl font-semibold">{fmtEUR(amount)}</p>
        <p className="text-xs text-muted-foreground">
          Scadenza {new Date(dueDate).toLocaleDateString('it-IT')} · tributo 3918
        </p>
        <Button size="sm" variant="outline" disabled={working || amount <= 0} onClick={onGenerate}>
          Genera F24
        </Button>
      </CardContent>
    </Card>
  );
}

export function UnitSharesTable({ shares }: { shares: ImuUnitShareDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Riparto millesimale</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="py-1 pr-2 font-normal">Unita</th>
              <th className="py-1 pr-2 font-normal">Condomino</th>
              <th className="py-1 pr-2 text-right font-normal">Millesimi</th>
              <th className="py-1 pr-2 text-right font-normal">Acconto</th>
              <th className="py-1 pr-2 text-right font-normal">Saldo</th>
              <th className="py-1 text-right font-normal">Annuo</th>
            </tr>
          </thead>
          <tbody>
            {shares.map((share) => (
              <tr key={share.unitId} className="border-b last:border-0">
                <td className="py-1 pr-2">{share.unitNumber}</td>
                <td className="py-1 pr-2">{share.condominoName || '—'}</td>
                <td className="py-1 pr-2 text-right">{share.millesimi.toLocaleString('it-IT')}</td>
                <td className="py-1 pr-2 text-right">{fmtEUR(share.quotaAcconto)}</td>
                <td className="py-1 pr-2 text-right">{fmtEUR(share.quotaSaldo)}</td>
                <td className="py-1 text-right font-medium">{fmtEUR(share.quotaAnnua)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
