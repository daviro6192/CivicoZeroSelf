'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Building2, MapPin, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

interface ConnectProperty {
  id: string;
  number: string;
  floor: number;
  sqm: number;
  millesimi: number;
  buildingId: string;
  building: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
}

interface MyBuilding {
  id: string;
  name: string;
  address: string;
  unit: { number: string; floor: number; sqm: number; millesimi: number };
}

export default function ImmobiliPage(): ReactElement {
  const [myBuildings, setMyBuildings] = useState<MyBuilding[]>([]);

  const load = useCallback(async () => {
    try {
      const props = await api<ConnectProperty[]>('/auth/me/properties');
      setMyBuildings(
        props.map((p) => ({
          id: p.building.id,
          name: p.building.name,
          address: p.building.address,
          unit: { number: p.number, floor: p.floor, sqm: p.sqm, millesimi: p.millesimi },
        })),
      );
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="I Miei Immobili"
        description={`${String(myBuildings.length)} ${myBuildings.length === 1 ? 'proprietà associata' : 'proprietà associate'} al tuo account`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {myBuildings.map((building) => (
          <Link key={building.id} href={`/connect/immobili/${building.id}`}>
            <Card className="hover:shadow-md transition-shadow h-full">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Building2 className="h-7 w-7 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{building.name}</CardTitle>
                    <CardDescription className="text-base flex items-center gap-1.5 mt-1">
                      <MapPin className="h-4 w-4" />
                      {building.address}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Interno</p>
                    <p className="text-lg font-semibold">{building.unit.number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Piano</p>
                    <p className="text-lg font-semibold">{building.unit.floor}&deg;</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Superficie</p>
                    <p className="text-lg font-semibold">{building.unit.sqm} m&sup2;</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Millesimi</p>
                    <p className="text-lg font-semibold">{building.unit.millesimi}/1000</p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <span className="text-sm text-primary flex items-center gap-1">
                  Vedi dettagli <ChevronRight className="h-4 w-4" />
                </span>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
