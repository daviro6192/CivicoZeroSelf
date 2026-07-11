import { FileText, Scale, Landmark, ScrollText, ShieldCheck, Receipt, FolderOpen, Mail, Award } from 'lucide-react';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { DOCUMENT_CATEGORY_LABELS } from '@civicozero/shared/types/enums';

export const CATEGORY_ICONS: Record<string, typeof FileText> = {
  regolamento: Scale,
  bilancio: Landmark,
  verbale: ScrollText,
  contratto: FileText,
  certificazione: ShieldCheck,
  assicurazione: ShieldCheck,
  estratto_conto: Receipt,
  convocazione: Mail,
  nomina: Award,
  altro: FolderOpen,
};

export const CATEGORY_COLORS: Record<string, string> = {
  regolamento: 'bg-violet-50 text-violet-500',
  bilancio: 'bg-emerald-50 text-emerald-500',
  verbale: 'bg-blue-50 text-blue-500',
  contratto: 'bg-amber-50 text-amber-500',
  certificazione: 'bg-red-50 text-red-500',
  assicurazione: 'bg-pink-50 text-pink-500',
  estratto_conto: 'bg-cyan-50 text-cyan-500',
  convocazione: 'bg-indigo-50 text-indigo-500',
  nomina: 'bg-orange-50 text-orange-500',
  altro: 'bg-muted text-muted-foreground',
};

export const CATEGORY_LABELS = DOCUMENT_CATEGORY_LABELS;

const PERMANENT_CATEGORIES = new Set(['regolamento', 'certificazione']);
export const PERMANENT_TAB = 'Permanenti';

export function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1048576) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT');
}

export function isPermanent(doc: DocumentResponseDto): boolean {
  return PERMANENT_CATEGORIES.has(doc.category);
}

export function getTabs(docs: DocumentResponseDto[]): string[] {
  const years = new Set<number>();
  let hasPermanent = false;
  for (const d of docs) {
    if (isPermanent(d)) {
      hasPermanent = true;
    } else {
      years.add(new Date(d.createdAt).getFullYear());
    }
  }
  const sortedYears = Array.from(years)
    .sort((a, b) => b - a)
    .map(String);
  return hasPermanent ? [...sortedYears, PERMANENT_TAB] : sortedYears;
}

export function filterBySearch(docs: DocumentResponseDto[], query: string): DocumentResponseDto[] {
  const q = query.toLowerCase();
  return docs.filter((d) => {
    const name = d.name.toLowerCase();
    const notes = d.notes?.toLowerCase() ?? '';
    const tags = d.tags?.join(' ').toLowerCase() ?? '';
    return name.includes(q) || notes.includes(q) || tags.includes(q);
  });
}

export function getTabDocuments(docs: DocumentResponseDto[], tab: string): DocumentResponseDto[] {
  if (tab === PERMANENT_TAB) {
    return docs.filter(isPermanent);
  }
  const year = Number(tab);
  return docs.filter((d) => !isPermanent(d) && new Date(d.createdAt).getFullYear() === year);
}

export function groupByCategory(docs: DocumentResponseDto[]): Map<string, DocumentResponseDto[]> {
  const map = new Map<string, DocumentResponseDto[]>();
  for (const d of docs) {
    const list = map.get(d.category) ?? [];
    list.push(d);
    map.set(d.category, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return map;
}

export function getLastUploaded(docs: DocumentResponseDto[]): string | null {
  return docs.reduce<string | null>((latest, d) => {
    if (!latest) {
      return d.createdAt;
    }
    return new Date(d.createdAt).getTime() > new Date(latest).getTime() ? d.createdAt : latest;
  }, null);
}
