import { Pipe, PipeTransform } from '@angular/core';

/** "agora", "5 min", "3 h", "2 d" ou a data, no estilo de rede social. */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    if (!iso) return '';
    const date = new Date(iso);
    const s = Math.floor((Date.now() - date.getTime()) / 1000);
    if (s < 60) return 'agora';
    if (s < 3600) return `${Math.floor(s / 60)} min`;
    if (s < 86400) return `${Math.floor(s / 3600)} h`;
    if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }
}
