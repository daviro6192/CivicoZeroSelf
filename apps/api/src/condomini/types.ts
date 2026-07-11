export interface ExportBuilding {
  name: string;
  address: string;
  city: string;
  cap: string;
  cf: string | null;
}

export interface StaleCondomino {
  user: { firstName: string; lastName: string; email: string };
  unitCondomini: Array<{
    unit: { building: { id: string; name: string; studioId: string } };
  }>;
}
