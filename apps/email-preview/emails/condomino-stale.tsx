import * as React from 'react';
import { CondominoStale } from '../../api/src/email/templates/condomino-stale';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <CondominoStale
      thresholdDays={90}
      entries={[
        { firstName: 'Mario', lastName: 'Rossi', email: 'mario.rossi@email.it' },
        { firstName: 'Anna', lastName: 'Bianchi', email: 'anna.bianchi@email.it' },
        { firstName: 'Luca', lastName: 'Verdi', email: 'luca.verdi@email.it' },
      ]}
      studioInfo={mockStudio}
    />
  );
}
