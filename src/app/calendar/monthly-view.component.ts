import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvailabilityBlock } from '../core/models';

interface DayCell {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  colorClass: string;
}

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

@Component({
  selector: 'app-monthly-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <button
          (click)="navigate(-1)"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-150 text-gray-500 hover:text-gray-700"
          aria-label="Mes anterior"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div class="text-center">
          <h2 class="text-lg font-semibold text-gray-800 capitalize">{{ monthLabel }}</h2>
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="goToToday()"
            class="text-sm font-medium text-primary-600 hover:text-primary-700 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-colors duration-150"
          >
            Hoy
          </button>
          <button
            (click)="navigate(1)"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-150 text-gray-500 hover:text-gray-700"
            aria-label="Mes siguiente"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Weekday headers -->
      <div class="grid grid-cols-7 border-b border-gray-100">
        @for (wd of weekdays; track wd) {
          <div class="py-2 text-center text-xs font-semibold text-gray-400 uppercase tracking-wide">{{ wd }}</div>
        }
      </div>

      <!-- Day grid -->
      <div class="grid grid-cols-7">
        @for (cell of dayCells; track cell.date.toISOString()) {
          <button
            (click)="onDayClick(cell)"
            class="relative flex flex-col items-center pt-3 pb-2 min-h-[80px] border-b border-r border-gray-50 last:border-r-0 hover:bg-gray-50 transition-colors duration-150 focus:outline-none focus:bg-gray-50"
            [class.opacity-40]="!cell.isCurrentMonth"
          >
            <!-- Day number -->
            <span
              class="text-sm font-medium w-8 h-8 flex items-center justify-center rounded-full transition-colors"
              [class.ring-2]="cell.isToday"
              [class.ring-primary-500]="cell.isToday"
              [class.text-primary-600]="cell.isToday"
              [class.font-bold]="cell.isToday"
              [class.text-gray-700]="!cell.isToday && cell.isCurrentMonth"
              [class.text-gray-400]="!cell.isCurrentMonth"
            >
              {{ cell.dayNumber }}
            </span>

            <!-- Color bar indicator -->
            <div class="mt-auto w-2/3 h-1.5 rounded-full mt-2" [class]="cell.colorClass"></div>
          </button>
        }
      </div>

      <!-- Legend -->
      <div class="flex items-center justify-center gap-4 px-6 py-3 border-t border-gray-50">
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-full bg-green-400"></div>
          <span class="text-xs text-gray-400">Libre</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-full bg-red-300"></div>
          <span class="text-xs text-gray-400">Ocupado</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-full bg-amber-400"></div>
          <span class="text-xs text-gray-400">Mixto</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-full bg-gray-200"></div>
          <span class="text-xs text-gray-400">Sin datos</span>
        </div>
      </div>
    </div>
  `,
})
export class MonthlyViewComponent implements OnChanges {
  @Input() blocks: AvailabilityBlock[] = [];
  @Input() year = new Date().getFullYear();
  @Input() month = new Date().getMonth() + 1; // 1-indexed

  @Output() daySelected = new EventEmitter<Date>();
  @Output() monthChanged = new EventEmitter<{ year: number; month: number }>();

  weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  dayCells: DayCell[] = [];

  get monthLabel(): string {
    const d = new Date(this.year, this.month - 1, 1);
    return d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this.buildGrid();
  }

  private buildGrid(): void {
    const today = toDateStr(new Date());
    const firstOfMonth = new Date(this.year, this.month - 1, 1);
    // Monday = 0 ... Sunday = 6
    let startDow = firstOfMonth.getDay() - 1; // JS: 0=Sun, 1=Mon...
    if (startDow < 0) startDow = 6; // Sunday becomes index 6

    const cells: DayCell[] = [];
    const cursor = new Date(firstOfMonth);
    cursor.setDate(cursor.getDate() - startDow);

    // Build block lookup by date string
    const blocksByDate = new Map<string, AvailabilityBlock[]>();
    for (const b of this.blocks) {
      const list = blocksByDate.get(b.date) ?? [];
      list.push(b);
      blocksByDate.set(b.date, list);
    }

    for (let i = 0; i < 42; i++) {
      const dateStr = toDateStr(cursor);
      const dayBlocks = blocksByDate.get(dateStr) ?? [];
      cells.push({
        date: new Date(cursor),
        dayNumber: cursor.getDate(),
        isCurrentMonth: cursor.getMonth() + 1 === this.month,
        isToday: dateStr === today,
        colorClass: this.colorClassForBlocks(dayBlocks),
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    this.dayCells = cells;
  }

  private colorClassForBlocks(dayBlocks: AvailabilityBlock[]): string {
    if (dayBlocks.length === 0) return 'bg-gray-200';

    let freeMinutes = 0;
    let busyMinutes = 0;

    for (const b of dayBlocks) {
      const start = timeToMinutes(b.start_time);
      const end = timeToMinutes(b.end_time);
      const duration = end - start;
      if (duration <= 0) continue;
      if (b.type === 'free') freeMinutes += duration;
      else busyMinutes += duration;
    }

    if (freeMinutes === 0 && busyMinutes === 0) return 'bg-gray-200';
    if (freeMinutes > busyMinutes) return 'bg-green-400';
    if (busyMinutes > freeMinutes) return 'bg-red-300';
    return 'bg-amber-400';
  }

  navigate(delta: number): void {
    let newMonth = this.month + delta;
    let newYear = this.year;
    if (newMonth > 12) { newMonth = 1; newYear++; }
    if (newMonth < 1) { newMonth = 12; newYear--; }
    this.monthChanged.emit({ year: newYear, month: newMonth });
  }

  goToToday(): void {
    const now = new Date();
    this.monthChanged.emit({ year: now.getFullYear(), month: now.getMonth() + 1 });
  }

  onDayClick(cell: DayCell): void {
    this.daySelected.emit(cell.date);
  }
}
