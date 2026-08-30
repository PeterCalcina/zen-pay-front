import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: HttpErrorResponse): string {
  const message = error.error?.message;
  if (Array.isArray(message)) {
    return message.join(', ');
  }
  if (typeof message === 'string' && message.trim()) {
    return message;
  }
  if (error.status === 0) {
    return 'No hay conexión. Revisá internet e intentá de nuevo.';
  }
  if (error.status === 401) {
    return 'Entrá de nuevo, por favor.';
  }
  return 'Algo salió mal. Intentá otra vez.';
}
