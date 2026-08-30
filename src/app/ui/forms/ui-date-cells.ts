import type { Dayjs } from 'dayjs';

export type DateCell = { day: string; iso: string | null; today: boolean; selected: boolean };

export function buildDateCells(view: Dayjs, selected: string, today: string): DateCell[] {
  const start = view.startOf('month');
  const pad = (start.day() + 6) % 7;
  const cells: DateCell[] = [];
  for (let i = 0; i < pad; i++) {
    cells.push({ day: '', iso: null, today: false, selected: false });
  }
  for (let day = 1; day <= start.daysInMonth(); day++) {
    const iso = start.date(day).format('YYYY-MM-DD');
    cells.push({
      day: String(day),
      iso,
      today: iso === today,
      selected: iso === selected,
    });
  }
  return cells;
}
