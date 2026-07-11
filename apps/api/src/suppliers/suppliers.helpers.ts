import { BadRequestException } from '@nestjs/common';
import { RITENUTA_TYPES } from '@civicozero/shared';

export function assertValidRitenutaType(value: number | undefined): void {
  if (value !== undefined && !(RITENUTA_TYPES as readonly number[]).includes(value)) {
    throw new BadRequestException('INVALID_RITENUTA_TYPE');
  }
}

export function splitContactName(contact: string): { firstName: string; lastName: string } {
  const trimmed = contact.trim();
  if (!trimmed) {
    return { firstName: '', lastName: '' };
  }
  const idx = trimmed.indexOf(' ');
  if (idx === -1) {
    return { firstName: trimmed, lastName: '' };
  }
  return { firstName: trimmed.slice(0, idx), lastName: trimmed.slice(idx + 1).trim() };
}
