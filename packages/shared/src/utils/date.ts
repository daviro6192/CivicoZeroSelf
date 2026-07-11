// all dates stored as utc in db, displayed as europe/rome in frontend

export function formatDate(utcDate: string): string {
  return new Date(utcDate).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
}

export function formatDateTime(utcDate: string): string {
  return new Date(utcDate).toLocaleString('it-IT', { timeZone: 'Europe/Rome' });
}

export function formatTime(utcDate: string): string {
  return new Date(utcDate).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
}
