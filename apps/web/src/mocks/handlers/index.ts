import { authHandlers } from './auth.handlers';
import { buildingsHandlers } from './buildings.handlers';
import { unitsHandlers } from './units.handlers';
import { condominiHandlers } from './condomini.handlers';
import { suppliersHandlers } from './suppliers.handlers';
import { financeHandlers } from './finance.handlers';
import { delinquencyHandlers } from './delinquency.handlers';
import { documentsHandlers } from './documents.handlers';
import { maintenanceHandlers } from './maintenance.handlers';
import { assembliesHandlers } from './assemblies.handlers';
import { notificationsHandlers } from './notifications.handlers';
import { communicationsHandlers } from './communications.handlers';
import { ticketsHandlers } from './tickets.handlers';
import { studioHandlers } from './studio.handlers';
import { billingHandlers } from './billing.handlers';
import { aiHandlers } from './ai.handlers';
import { cmsHandlers } from './cms.handlers';
import { contactHandlers } from './contact.handlers';
import { dashboardHandlers } from './dashboard.handlers';
import { connectHandlers } from './connect.handlers';
import { adminHandlers } from './admin.handlers';
import { gdprHandlers } from './gdpr.handlers';

export const handlers = [
  ...authHandlers,
  ...buildingsHandlers,
  ...unitsHandlers,
  ...condominiHandlers,
  ...suppliersHandlers,
  ...financeHandlers,
  ...delinquencyHandlers,
  ...documentsHandlers,
  ...maintenanceHandlers,
  ...assembliesHandlers,
  ...notificationsHandlers,
  ...communicationsHandlers,
  ...ticketsHandlers,
  ...studioHandlers,
  ...billingHandlers,
  ...aiHandlers,
  ...cmsHandlers,
  ...contactHandlers,
  ...dashboardHandlers,
  ...connectHandlers,
  ...adminHandlers,
  ...gdprHandlers,
];
