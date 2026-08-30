import dayjs from 'dayjs';
import { buildDateCells } from '../src/app/ui/forms/ui-date-cells.ts';

const cells = buildDateCells(dayjs('2026-08-01'), '2026-08-29', '2026-08-29');
const first = cells.find((cell) => cell.day === '1');
const picked = cells.find((cell) => cell.selected);

if (cells.filter((cell) => !cell.iso).length !== 5) {
  throw new Error('agosto 2026 empieza sábado: 5 huecos (lunes primero)');
}
if (first?.iso !== '2026-08-01' || picked?.iso !== '2026-08-29' || !picked.today) {
  throw new Error('celdas del mes mal armadas');
}

console.log('ok');
