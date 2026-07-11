import * as React from 'react';
import { StaffDisabled } from '../../../api/src/email/templates/gdpr/staff-disabled';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <StaffDisabled
      staffName="Anna Verdi"
      studioName="Studio Bianchi Amministrazioni"
      disabledAt="27 aprile 2026"
      studioInfo={mockStudio}
    />
  );
}
