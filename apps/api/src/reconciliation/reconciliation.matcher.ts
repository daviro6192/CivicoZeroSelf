// Deterministic reconciliation matcher: classifies a bank movement against the
// open documents of its building (unpaid acquired invoices for uscite, open
// rates for entrate) with green/yellow/red severity. Matching combines the
// "concatenato" of amount, invoice number in the causale and supplier name.

export interface MatchableInvoice {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  residual: number;
  issueDate: string;
}

export interface MatchableRate {
  id: string;
  label: string;
  residual: number;
  condominoNames: string[];
}

export interface MovementInput {
  id: string;
  amount: number;
  sign: 'entrata' | 'uscita';
  description: string;
  counterpart?: string;
  date: string;
}

export interface MatchTarget {
  invoiceId?: string;
  rateId?: string;
  amount: number;
  label: string;
}

export interface MatchProposal {
  targets: MatchTarget[];
  score: number;
  reason: string;
  // True when the allocation settles every target in full AND covers the whole movement.
  exact: boolean;
}

export type MatchSeverity = 'green' | 'yellow' | 'red';

export interface MovementClassification {
  movementId: string;
  severity: MatchSeverity;
  proposals: MatchProposal[];
}

const CENT = 0.005;
const MAX_COMBO_INVOICES = 3;
const MAX_PROPOSALS = 5;

function sameAmount(a: number, b: number): boolean {
  return Math.abs(a - b) < CENT;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Company names lose legal suffixes so "Pulizie Splendide" matches "PULIZIE SPLENDIDE SRL".
function normalizeCompany(value: string): string {
  return normalizeText(value.replace(/\b(srl|spa|snc|sas|srls|s\.r\.l\.|s\.p\.a\.|s\.n\.c\.|s\.a\.s\.)\b/gi, ''));
}

export function textContainsCompany(text: string, company: string): boolean {
  const haystack = normalizeText(text);
  const needle = normalizeCompany(company);
  return needle.length >= 4 && haystack.includes(needle);
}

export function textContainsNumber(text: string, invoiceNumber: string): boolean {
  const haystack = normalizeText(text);
  const needle = normalizeText(invoiceNumber);
  return needle.length >= 3 && haystack.includes(needle);
}

function movementText(movement: MovementInput): string {
  return `${movement.description} ${movement.counterpart ?? ''}`;
}

function invoiceScore(movement: MovementInput, invoice: MatchableInvoice): { score: number; reasons: string[] } {
  const text = movementText(movement);
  let score = 0;
  const reasons: string[] = [];
  if (sameAmount(invoice.residual, movement.amount)) {
    score += 0.5;
    reasons.push('importo identico');
  } else if (movement.amount < invoice.residual - CENT) {
    score += 0.15;
    reasons.push('acconto parziale');
  }
  if (textContainsNumber(text, invoice.number)) {
    score += 0.35;
    reasons.push('numero fattura in causale');
  }
  if (textContainsCompany(text, invoice.supplierName)) {
    score += 0.25;
    reasons.push('fornitore in causale');
  }
  return { score, reasons };
}

function singleInvoiceProposals(movement: MovementInput, invoices: MatchableInvoice[]): MatchProposal[] {
  const proposals: MatchProposal[] = [];
  for (const invoice of invoices) {
    const { score, reasons } = invoiceScore(movement, invoice);
    if (score < 0.2) {
      continue;
    }
    proposals.push({
      targets: [
        {
          invoiceId: invoice.id,
          amount: Math.min(movement.amount, invoice.residual),
          label: `Fattura ${invoice.number} - ${invoice.supplierName}`,
        },
      ],
      score,
      reason: reasons.join(', '),
      exact: sameAmount(invoice.residual, movement.amount),
    });
  }
  return proposals;
}

// Combinations of open invoices of the same supplier whose residuals sum to the movement.
function comboProposals(movement: MovementInput, invoices: MatchableInvoice[]): MatchProposal[] {
  const bySupplier = new Map<string, MatchableInvoice[]>();
  for (const invoice of invoices) {
    const list = bySupplier.get(invoice.supplierId) ?? [];
    list.push(invoice);
    bySupplier.set(invoice.supplierId, list);
  }
  const proposals: MatchProposal[] = [];
  for (const group of bySupplier.values()) {
    if (group.length < 2) {
      continue;
    }
    for (const combo of combinations(group, MAX_COMBO_INVOICES)) {
      const total = combo.reduce((sum, invoice) => sum + invoice.residual, 0);
      if (!sameAmount(total, movement.amount)) {
        continue;
      }
      const supplierMatch = textContainsCompany(movementText(movement), combo[0]?.supplierName ?? '');
      proposals.push({
        targets: combo.map((invoice) => ({
          invoiceId: invoice.id,
          amount: invoice.residual,
          label: `Fattura ${invoice.number} - ${invoice.supplierName}`,
        })),
        score: 0.5 + (supplierMatch ? 0.2 : 0),
        reason: `${String(combo.length)} fatture dello stesso fornitore sommano all'importo`,
        exact: true,
      });
    }
  }
  return proposals;
}

function* combinations<T>(items: T[], maxSize: number): Generator<T[]> {
  const n = items.length;
  for (let size = 2; size <= Math.min(maxSize, n); size++) {
    const indices = Array.from({ length: size }, (_, i) => i);
    let exhausted = false;
    while (!exhausted) {
      yield indices.map((i) => items[i] as T);
      let pivot = size - 1;
      while (pivot >= 0 && indices[pivot] === n - size + pivot) {
        pivot--;
      }
      if (pivot < 0) {
        exhausted = true;
        continue;
      }
      indices[pivot] = (indices[pivot] ?? 0) + 1;
      for (let j = pivot + 1; j < size; j++) {
        indices[j] = (indices[j - 1] ?? 0) + 1;
      }
    }
  }
}

function rateProposals(movement: MovementInput, rates: MatchableRate[]): MatchProposal[] {
  const proposals: MatchProposal[] = [];
  for (const rate of rates) {
    const exact = sameAmount(rate.residual, movement.amount);
    const partial = movement.amount < rate.residual - CENT;
    if (!exact && !partial) {
      continue;
    }
    const nameMatch = rate.condominoNames.some((name) => textContainsCompany(movementText(movement), name));
    const score = (exact ? 0.5 : 0.15) + (nameMatch ? 0.3 : 0);
    if (score < 0.2) {
      continue;
    }
    proposals.push({
      targets: [{ rateId: rate.id, amount: Math.min(movement.amount, rate.residual), label: rate.label }],
      score,
      reason: [exact ? 'importo identico' : 'acconto parziale', ...(nameMatch ? ['condomino in causale'] : [])].join(
        ', ',
      ),
      exact,
    });
  }
  return proposals;
}

function isPerfect(proposal: MatchProposal): boolean {
  return proposal.targets.length === 1 && proposal.exact && proposal.score >= 0.75;
}

export function classifyMovement(
  movement: MovementInput,
  invoices: MatchableInvoice[],
  rates: MatchableRate[],
): MovementClassification {
  const raw =
    movement.sign === 'uscita'
      ? [...singleInvoiceProposals(movement, invoices), ...comboProposals(movement, invoices)]
      : rateProposals(movement, rates);
  const proposals = raw.sort((a, b) => b.score - a.score).slice(0, MAX_PROPOSALS);
  if (proposals.length === 0) {
    return { movementId: movement.id, severity: 'red', proposals: [] };
  }
  const [best, second] = proposals;
  const unambiguous = !second || (best?.score ?? 0) - second.score >= 0.2;
  const severity: MatchSeverity = best && isPerfect(best) && unambiguous ? 'green' : 'yellow';
  return { movementId: movement.id, severity, proposals };
}
