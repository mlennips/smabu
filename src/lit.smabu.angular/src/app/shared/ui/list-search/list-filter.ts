import { formatDate, formatNumber } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

export type ListSearchValue = string | number | null | undefined;

export function listDate(value: Date | null | undefined, format = 'dd.MM.yyyy', timezone?: string): string {
  return value ? formatDate(value, format, 'en-US', timezone) : '';
}

export function listNumber(value: number | null | undefined): string {
  return value == null ? '' : formatNumber(value, 'en-US', '1.2-2');
}

@Pipe({ name: 'listFilter' })
export class ListFilter implements PipeTransform {
  transform<T>(items: readonly T[], query: string, fields: (item: T) => readonly ListSearchValue[]): readonly T[] {
    const term = query.trim().toLocaleLowerCase('de-DE');
    if (!term) return items;
    return items.filter((item) => fields(item).some((value) => String(value ?? '').toLocaleLowerCase('de-DE').includes(term)));
  }
}
