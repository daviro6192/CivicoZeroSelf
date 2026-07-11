import { FieldDefine } from '../../decorators';

export class GlobalSearchQueryDto {
  @FieldDefine({ description: 'search query', minLength: 2, maxLength: 100, example: 'aurora' })
  q: string;
}

export class GlobalSearchBuildingHitDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building name' })
  name: string;

  @FieldDefine({ description: 'address', required: false })
  address?: string;

  @FieldDefine({ description: 'city', required: false })
  city?: string;
}

export class GlobalSearchTicketHitDto {
  @FieldDefine({ description: 'ticket id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'ticket title' })
  title: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;
}

export class GlobalSearchCondominoHitDto {
  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name' })
  firstName: string;

  @FieldDefine({ description: 'last name' })
  lastName: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;
}

export class GlobalSearchAssemblyHitDto {
  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'assembly title' })
  title: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;
}

export class GlobalSearchSupplierHitDto {
  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'company name' })
  company: string;

  @FieldDefine({ description: 'contact name', required: false })
  contact?: string;
}

export class GlobalSearchMaintenanceHitDto {
  @FieldDefine({ description: 'maintenance id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'maintenance title' })
  title: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;
}

export class GlobalSearchDocumentHitDto {
  @FieldDefine({ description: 'document id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'document name' })
  name: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;
}

export class GlobalSearchResultDto {
  @FieldDefine({ description: 'matching buildings', type: [GlobalSearchBuildingHitDto] })
  buildings: GlobalSearchBuildingHitDto[];

  @FieldDefine({ description: 'matching tickets', type: [GlobalSearchTicketHitDto] })
  tickets: GlobalSearchTicketHitDto[];

  @FieldDefine({ description: 'matching condomini', type: [GlobalSearchCondominoHitDto] })
  condomini: GlobalSearchCondominoHitDto[];

  @FieldDefine({ description: 'matching assemblies', type: [GlobalSearchAssemblyHitDto] })
  assemblies: GlobalSearchAssemblyHitDto[];

  @FieldDefine({ description: 'matching suppliers', type: [GlobalSearchSupplierHitDto] })
  suppliers: GlobalSearchSupplierHitDto[];

  @FieldDefine({ description: 'matching maintenances', type: [GlobalSearchMaintenanceHitDto] })
  maintenances: GlobalSearchMaintenanceHitDto[];

  @FieldDefine({ description: 'matching documents', type: [GlobalSearchDocumentHitDto] })
  documents: GlobalSearchDocumentHitDto[];
}
