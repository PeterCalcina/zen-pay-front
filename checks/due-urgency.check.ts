import dayjs from 'dayjs';
import { dueUrgency } from '../src/app/core/dayjs.ts';

if (dueUrgency(null) !== 'none') {
  throw new Error('sin fecha no pinta');
}
if (dueUrgency(dayjs().subtract(1, 'day').format('YYYY-MM-DD')) !== 'late') {
  throw new Error('ayer es vencida');
}
if (dueUrgency(dayjs().add(3, 'day').format('YYYY-MM-DD')) !== 'soon') {
  throw new Error('en 3 días está cerca');
}
if (dueUrgency(dayjs().add(20, 'day').format('YYYY-MM-DD')) !== 'none') {
  throw new Error('lejos no pinta');
}

console.log('ok');
