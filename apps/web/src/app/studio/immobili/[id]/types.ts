export interface UnitCondominoSummary {
  id: string;
  condominoId: string;
  condominoName: string;
  titolo: string;
  isMain?: boolean;
}

export interface UnitItem {
  id: string;
  buildingId: string;
  floor: number;
  number: string;
  type: string;
  sqm: number;
  millesimi: number;
  condominoId?: string;
  condominoName?: string;
  condomini?: UnitCondominoSummary[];
}

export interface UnitsListResponse {
  data: UnitItem[];
  meta: { total: number };
  millesimalTotal: number;
  millesimalWarning: boolean;
}

export interface CondominoItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  millesimi: number;
  buildingId: string;
  units?: { unitNumber: string; floor: number; millesimi: number; titolo: string; isMain?: boolean }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

export const fmt = (a: number): string =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
