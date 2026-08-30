import dayjs from 'dayjs';

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) {
    return 'Sin fecha';
  }
  return dayjs(value).format('DD/MM/YYYY');
}

export function toIsoDate(value: string | Date | null | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : undefined;
}

export function addMonthsIso(value: string | Date | null | undefined, months: number): string {
  const base = value && dayjs(value).isValid() ? dayjs(value) : dayjs();
  return base.add(months, 'month').format('YYYY-MM-DD');
}

export function dueUrgency(value: string | Date | null | undefined): 'none' | 'soon' | 'late' {
  if (!value || !dayjs(value).isValid()) {
    return 'none';
  }
  const due = dayjs(value);
  if (due.isBefore(dayjs(), 'day')) {
    return 'late';
  }
  if (!due.isAfter(dayjs().add(7, 'day'), 'day')) {
    return 'soon';
  }
  return 'none';
}

export { dayjs };
