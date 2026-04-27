import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, ElementRef, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvailabilityBlock } from '../core/models';

const HOUR_HEIGHT = 60; // px per hour
const TOTAL_HEIGHT = HOUR_HEIGHT * 24;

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

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function snapTo15(minutes: number): number {
  return Math.round(minutes / 15) * 15;
}

interface RenderedBlock {
  block: AvailabilityBlock;
  top: number;
  height: number;
  isOwn: boolean;
  bgClass: string;
  opacity: number;
  label: string;
  contactName?: string;
}

export interface ContactOverlayBlock {
  block: AvailabilityBlock;
  color: string;
  contactName: string;
}

@Component({
  selector: 'app-weekly-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <!-- Week Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <button
          (click)="navigate(-1)"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-150 text-gray-500 hover:text-gray-700"
          aria-label="Semana anterior"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div class="flex items-center gap-3">
          <button
            (click)="onBackToMonth()"
            class="text-sm font-medium text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors duration-150"
          >
            Mes
          </button>
          <h2 class="text-base font-semibold text-gray-800">{{ weekLabel }}</h2>
        </div>

        <button
          (click)="navigate(1)"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-150 text-gray-500 hover:text-gray-700"
          aria-label="Semana siguiente"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <!-- Day column headers -->
      <div class="flex border-b border-gray-100">
        <!-- Time gutter -->
        <div class="w-14 shrink-0"></div>
        @for (day of weekDays; track day.dateStr) {
          <div
            class="flex-1 text-center py-2 border-l border-gray-100"
            [class.bg-primary-50]="day.isToday"
          >
            <p class="text-xs font-semibold text-gray-400 uppercase">{{ day.label }}</p>
            <p
              class="text-lg font-bold"
              [class.text-primary-600]="day.isToday"
              [class.text-gray-700]="!day.isToday"
            >{{ day.dayNumber }}</p>
          </div>
        }
      </div>

      <!-- Time Grid -->
      <div class="flex overflow-auto" style="max-height: 600px;">
        <!-- Hour labels -->
        <div class="w-14 shrink-0 relative" [style.height.px]="totalHeight">
          @for (hour of hours; track hour) {
            <div
              class="absolute left-0 right-0 pr-2 text-right"
              [style.top.px]="hour * hourHeight - 8"
            >
              <span class="text-xs text-gray-400">{{ formatHour(hour) }}</span>
            </div>
          }
        </div>

        <!-- Day columns -->
        @for (day of weekDays; track day.dateStr; let colIdx = $index) {
          <div
            #gridCol
            class="flex-1 relative border-l border-gray-100 select-none"
            [style.height.px]="totalHeight"
            (mousedown)="onMouseDown($event, day.date)"
            (mousemove)="onMouseMove($event)"
            (mouseup)="onMouseUp($event, day.date)"
            (mouseleave)="onMouseLeave()"
          >
            <!-- Hour lines -->
            @for (hour of hours; track hour) {
              <div
                class="absolute left-0 right-0 border-t border-gray-100"
                [style.top.px]="hour * hourHeight"
              ></div>
            }
            <!-- Half-hour lines -->
            @for (hour of hours; track hour) {
              <div
                class="absolute left-0 right-0 border-t border-dashed border-gray-50"
                [style.top.px]="hour * hourHeight + hourHeight / 2"
              ></div>
            }

            <!-- Own blocks -->
            @for (rb of renderedBlocksForDay(day.dateStr); track rb.block.id) {
              <div
                class="absolute left-1 right-1 rounded-md px-1.5 py-1 overflow-hidden cursor-pointer text-xs leading-tight transition-opacity hover:opacity-90"
                [style.top.px]="rb.top"
                [style.height.px]="rb.height"
                [class]="rb.bgClass"
                (click)="onBlockClick($event, rb.block)"
              >
                <p class="font-semibold truncate">{{ rb.label }}</p>
                <p class="opacity-75 truncate">{{ rb.block.start_time.slice(0,5) }}–{{ rb.block.end_time.slice(0,5) }}</p>
              </div>
            }

            <!-- Contact overlay blocks -->
            @for (rb of overlayBlocksForDay(day.dateStr); track rb.block.id) {
              <div
                class="absolute left-1 right-1 rounded-md px-1.5 py-1 overflow-hidden text-xs leading-tight pointer-events-none"
                [style.top.px]="rb.top"
                [style.height.px]="rb.height"
                [style.background-color]="rb.block.type === 'free' ? overlayFreeColor(rb) : overlayBusyColor(rb)"
                [style.opacity]="0.7"
              >
                <p class="font-semibold truncate text-white">{{ rb.contactName }}</p>
                <p class="opacity-80 text-white truncate">{{ rb.block.start_time.slice(0,5) }}–{{ rb.block.end_time.slice(0,5) }}</p>
              </div>
            }

            <!-- Drag selection rectangle -->
            @if (dragDay === day.date && dragStartY !== null && dragCurrentY !== null) {
              <div
                class="absolute left-1 right-1 bg-primary-200 border border-primary-400 rounded opacity-70 pointer-events-none"
                [style.top.px]="dragTop"
                [style.height.px]="dragHeight"
              ></div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class WeeklyViewComponent implements OnChanges {
  @Input() blocks: AvailabilityBlock[] = [];
  @Input() contactBlocks: ContactOverlayBlock[] = [];
  @Input() selectedDate = new Date();

  @Output() blockClicked = new EventEmitter<AvailabilityBlock>();
  @Output() slotSelected = new EventEmitter<{ date: Date; startTime: string; endTime: string }>();
  @Output() weekChanged = new EventEmitter<{ from: string; to: string }>();
  @Output() backToMonth = new EventEmitter<void>();

  hourHeight = HOUR_HEIGHT;
  totalHeight = TOTAL_HEIGHT;
  hours = Array.from({ length: 24 }, (_, i) => i);
  weekDays: { date: Date; dateStr: string; label: string; dayNumber: number; isToday: boolean }[] = [];

  // drag state
  dragDay: Date | null = null;
  dragStartY: number | null = null;
  dragCurrentY: number | null = null;
  private dragActive = false;

  private blocksByDate = new Map<string, AvailabilityBlock[]>();
  private overlayByDate = new Map<string, ContactOverlayBlock[]>();

  ngOnChanges(_changes: SimpleChanges): void {
    this.buildWeek();
    this.buildLookups();
  }

  get weekLabel(): string {
    if (this.weekDays.length === 0) return '';
    const first = this.weekDays[0].date;
    const last = this.weekDays[6].date;
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    return `${first.toLocaleDateString('es-ES', opts)} – ${last.toLocaleDateString('es-ES', { ...opts, year: 'numeric' })}`;
  }

  get dragTop(): number {
    if (this.dragStartY === null || this.dragCurrentY === null) return 0;
    return Math.min(this.dragStartY, this.dragCurrentY);
  }

  get dragHeight(): number {
    if (this.dragStartY === null || this.dragCurrentY === null) return 0;
    return Math.max(4, Math.abs(this.dragCurrentY - this.dragStartY));
  }

  private buildWeek(): void {
    const today = toDateStr(new Date());
    const d = new Date(this.selectedDate);
    const dow = d.getDay() === 0 ? 6 : d.getDay() - 1;
    d.setDate(d.getDate() - dow);

    this.weekDays = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(d);
      day.setDate(d.getDate() + i);
      const dateStr = toDateStr(day);
      return {
        date: day,
        dateStr,
        label: day.toLocaleDateString('es-ES', { weekday: 'short' }),
        dayNumber: day.getDate(),
        isToday: dateStr === today,
      };
    });
  }

  private buildLookups(): void {
    this.blocksByDate.clear();
    for (const b of this.blocks) {
      const list = this.blocksByDate.get(b.date) ?? [];
      list.push(b);
      this.blocksByDate.set(b.date, list);
    }

    this.overlayByDate.clear();
    for (const ob of this.contactBlocks) {
      const list = this.overlayByDate.get(ob.block.date) ?? [];
      list.push(ob);
      this.overlayByDate.set(ob.block.date, list);
    }
  }

  renderedBlocksForDay(dateStr: string): RenderedBlock[] {
    return (this.blocksByDate.get(dateStr) ?? []).map(b => this.toRendered(b, true));
  }

  overlayBlocksForDay(dateStr: string): (RenderedBlock & { contactName: string; color: string })[] {
    return (this.overlayByDate.get(dateStr) ?? []).map(ob => ({
      ...this.toRendered(ob.block, false),
      contactName: ob.contactName,
      color: ob.color,
    }));
  }

  private toRendered(b: AvailabilityBlock, isOwn: boolean): RenderedBlock {
    const startMins = timeToMinutes(b.start_time);
    const endMins = timeToMinutes(b.end_time);
    const top = (startMins / 60) * HOUR_HEIGHT;
    const height = Math.max(20, ((endMins - startMins) / 60) * HOUR_HEIGHT);
    const bgClass = b.type === 'free'
      ? 'bg-green-100 text-green-800 border border-green-300'
      : 'bg-red-100 text-red-800 border border-red-300';
    const typeLabel = b.type === 'free' ? 'Libre' : 'Ocupado';
    const label = b.label ? `${typeLabel} · ${b.label}` : typeLabel;
    return { block: b, top, height, isOwn, bgClass, opacity: isOwn ? 1 : 0.7, label };
  }

  overlayFreeColor(rb: { color: string }): string {
    return rb.color;
  }
  overlayBusyColor(rb: { color: string }): string {
    return rb.color;
  }

  formatHour(h: number): string {
    return `${String(h).padStart(2, '0')}:00`;
  }

  navigate(delta: number): void {
    const d = new Date(this.selectedDate);
    d.setDate(d.getDate() + delta * 7);
    this.selectedDate = d;
    this.buildWeek();
    const first = this.weekDays[0].date;
    const last = this.weekDays[6].date;
    this.weekChanged.emit({ from: toDateStr(first), to: toDateStr(last) });
  }

  onBackToMonth(): void {
    this.backToMonth.emit();
  }

  onBlockClick(event: MouseEvent, block: AvailabilityBlock): void {
    event.stopPropagation();
    this.blockClicked.emit(block);
  }

  onMouseDown(event: MouseEvent, date: Date): void {
    this.dragDay = date;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.dragStartY = event.clientY - rect.top;
    this.dragCurrentY = this.dragStartY;
    this.dragActive = true;
  }

  onMouseMove(event: MouseEvent): void {
    if (!this.dragActive || this.dragStartY === null) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.dragCurrentY = event.clientY - rect.top;
  }

  onMouseUp(event: MouseEvent, date: Date): void {
    if (!this.dragActive || this.dragStartY === null) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const endY = event.clientY - rect.top;

    const rawStartY = Math.min(this.dragStartY, endY);
    const rawEndY = Math.max(this.dragStartY, endY);

    const startMins = snapTo15(Math.round((rawStartY / HOUR_HEIGHT) * 60));
    const endMins = snapTo15(Math.round((rawEndY / HOUR_HEIGHT) * 60));

    const clampedStart = Math.max(0, Math.min(startMins, 23 * 60));
    const clampedEnd = Math.max(clampedStart + 15, Math.min(endMins, 24 * 60));

    if (clampedEnd > clampedStart + 5) {
      this.slotSelected.emit({
        date,
        startTime: minutesToTime(clampedStart),
        endTime: minutesToTime(clampedEnd),
      });
    }

    this.resetDrag();
  }

  onMouseLeave(): void {
    this.resetDrag();
  }

  private resetDrag(): void {
    this.dragActive = false;
    this.dragStartY = null;
    this.dragCurrentY = null;
    this.dragDay = null;
  }
}
