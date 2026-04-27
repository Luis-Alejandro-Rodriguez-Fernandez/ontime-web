import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { AvailabilityService } from '../core/availability.service';
import { ContactService } from '../core/contact.service';
import { AvailabilityBlock, CommonSlot, CreateBlockPayload, User } from '../core/models';
import { MonthlyViewComponent } from './monthly-view.component';
import { WeeklyViewComponent, ContactOverlayBlock } from './weekly-view.component';
import { BlockEditorComponent } from './block-editor.component';
import { ContactOverlayComponent, ContactToggleEvent } from './contact-overlay.component';
import { CommonSlotsComponent } from './common-slots.component';

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function weekBounds(date: Date): { from: string; to: string } {
  const d = new Date(date);
  const dow = d.getDay() === 0 ? 6 : d.getDay() - 1; // Mon=0
  d.setDate(d.getDate() - dow);
  const from = toDateStr(d);
  d.setDate(d.getDate() + 6);
  const to = toDateStr(d);
  return { from, to };
}

export interface ContactOverlay {
  contactId: number;
  contactName: string;
  color: string;
  blocks: AvailabilityBlock[];
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [
    CommonModule,
    MonthlyViewComponent,
    WeeklyViewComponent,
    BlockEditorComponent,
    ContactOverlayComponent,
    CommonSlotsComponent,
  ],
  template: `
    <div class="max-w-5xl mx-auto py-8 px-4">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-gray-800">Calendario</h1>
        <div class="flex items-center gap-2">
          <button
            (click)="switchView('month')"
            class="text-sm font-medium px-4 py-2 rounded-lg transition-colors duration-200"
            [class.bg-primary-600]="view === 'month'"
            [class.text-white]="view === 'month'"
            [class.bg-gray-100]="view !== 'month'"
            [class.text-gray-600]="view !== 'month'"
          >
            Mes
          </button>
          <button
            (click)="switchView('week')"
            class="text-sm font-medium px-4 py-2 rounded-lg transition-colors duration-200"
            [class.bg-primary-600]="view === 'week'"
            [class.text-white]="view === 'week'"
            [class.bg-gray-100]="view !== 'week'"
            [class.text-gray-600]="view !== 'week'"
          >
            Semana
          </button>

          <!-- Contactos toggle button -->
          <button
            (click)="contactOverlayOpen = !contactOverlayOpen"
            class="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg transition-colors duration-200"
            [class.bg-violet-600]="contactOverlayOpen"
            [class.text-white]="contactOverlayOpen"
            [class.bg-gray-100]="!contactOverlayOpen"
            [class.text-gray-600]="!contactOverlayOpen"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Contactos
          </button>
        </div>
      </div>

      <!-- Common slots banner -->
      <app-common-slots
        [active]="commonSlotsActive"
        [contactNames]="commonSlotsContactNames"
        (exit)="onExitCommonSlots()"
      />

      @if (view === 'month') {
        <app-monthly-view
          [blocks]="blocks"
          [year]="currentYear"
          [month]="currentMonth"
          (daySelected)="onDaySelected($event)"
          (monthChanged)="onMonthChanged($event)"
        />
      }

      @if (view === 'week') {
        <app-weekly-view
          [blocks]="blocks"
          [contactBlocks]="overlayContactBlocks"
          [selectedDate]="selectedDate"
          (blockClicked)="onBlockClicked($event)"
          (slotSelected)="onSlotSelected($event)"
          (weekChanged)="onWeekChanged($event)"
          (backToMonth)="switchView('month')"
        />
      }
    </div>

    <!-- Block editor modal -->
    <app-block-editor
      [visible]="editorVisible"
      [block]="editorBlock"
      [initialDate]="editorInitialDate"
      [initialStartTime]="editorInitialStart"
      [initialEndTime]="editorInitialEnd"
      (save)="onSaveBlock($event)"
      (update)="onUpdateBlock($event)"
      (delete)="onDeleteBlock($event)"
      (close)="closeEditor()"
    />

    <!-- Contact overlay panel -->
    <app-contact-overlay
      [open]="contactOverlayOpen"
      (openChange)="contactOverlayOpen = $event"
      (contactsToggled)="onContactsToggled($event)"
      (findCommonSlots)="onFindCommonSlots($event)"
    />
  `,
})
export class CalendarComponent implements OnInit, OnDestroy {
  view: 'month' | 'week' = 'month';

  currentYear = new Date().getFullYear();
  currentMonth = new Date().getMonth() + 1;
  selectedDate = new Date();

  blocks: AvailabilityBlock[] = [];
  overlayBlocks: ContactOverlay[] = [];
  overlayContactBlocks: ContactOverlayBlock[] = [];

  // Contact overlay state
  contactOverlayOpen = false;
  private activeContacts = new Map<number, { color: string; name: string }>();

  // Common slots state
  commonSlotsActive = false;
  commonSlotsContactNames: string[] = [];
  commonSlotsData: Record<string, CommonSlot[]> = {};

  // Block editor state
  editorVisible = false;
  editorBlock: AvailabilityBlock | null = null;
  editorInitialDate = '';
  editorInitialStart = '';
  editorInitialEnd = '';

  private subs: Subscription[] = [];

  constructor(
    public availabilityService: AvailabilityService,
    private contactService: ContactService,
  ) {}

  ngOnInit(): void {
    this.subs.push(
      this.availabilityService.blocks$().subscribe(b => this.blocks = b),
    );
    this.loadMonthBlocks();
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  switchView(v: 'month' | 'week'): void {
    this.view = v;
    if (v === 'month') {
      this.loadMonthBlocks();
    } else {
      this.loadWeekBlocks(this.selectedDate);
    }
  }

  onDaySelected(date: Date): void {
    this.selectedDate = date;
    this.view = 'week';
    this.loadWeekBlocks(date);
  }

  onMonthChanged(ev: { year: number; month: number }): void {
    this.currentYear = ev.year;
    this.currentMonth = ev.month;
    this.loadMonthBlocks();
  }

  onWeekChanged(ev: { from: string; to: string }): void {
    this.availabilityService.loadBlocks(ev.from, ev.to);
    this.reloadContactOverlayBlocks(ev.from, ev.to);
  }

  private loadMonthBlocks(): void {
    const from = `${this.currentYear}-${String(this.currentMonth).padStart(2, '0')}-01`;
    const lastDay = new Date(this.currentYear, this.currentMonth, 0).getDate();
    const to = `${this.currentYear}-${String(this.currentMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    this.availabilityService.loadBlocks(from, to);
  }

  private loadWeekBlocks(date: Date): void {
    const { from, to } = weekBounds(date);
    this.availabilityService.loadBlocks(from, to);
  }

  reloadCurrentView(): void {
    if (this.view === 'month') {
      this.loadMonthBlocks();
    } else {
      this.loadWeekBlocks(this.selectedDate);
    }
  }

  getCurrentRange(): { from: string; to: string } {
    if (this.view === 'week') {
      return weekBounds(this.selectedDate);
    }
    const from = `${this.currentYear}-${String(this.currentMonth).padStart(2, '0')}-01`;
    const lastDay = new Date(this.currentYear, this.currentMonth, 0).getDate();
    const to = `${this.currentYear}-${String(this.currentMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  }

  // ----- Contact overlay -----

  onContactsToggled(ev: ContactToggleEvent): void {
    if (ev.selected) {
      this.activeContacts.set(ev.contactId, { color: ev.color, name: ev.name });
    } else {
      this.activeContacts.delete(ev.contactId);
    }
    this.reloadContactOverlayBlocksForCurrentView();
  }

  private reloadContactOverlayBlocksForCurrentView(): void {
    if (this.commonSlotsActive) return; // don't clobber common slots overlay
    const ids = Array.from(this.activeContacts.keys());
    if (ids.length === 0) {
      this.overlayContactBlocks = [];
      return;
    }
    const { from, to } = this.getCurrentRange();
    this.loadContactBlocksForRange(from, to, ids);
  }

  private reloadContactOverlayBlocks(from: string, to: string): void {
    if (this.commonSlotsActive) return;
    const ids = Array.from(this.activeContacts.keys());
    if (ids.length === 0) return;
    this.loadContactBlocksForRange(from, to, ids);
  }

  private loadContactBlocksForRange(from: string, to: string, ids: number[]): void {
    this.availabilityService.loadContactBlocks(from, to, ids).subscribe({
      next: res => {
        const result: ContactOverlayBlock[] = [];
        for (const [idStr, blockArr] of Object.entries(res.data)) {
          const id = Number(idStr);
          const meta = this.activeContacts.get(id);
          if (!meta) continue;
          for (const block of blockArr) {
            result.push({ block, color: meta.color, contactName: meta.name });
          }
        }
        this.overlayContactBlocks = result;
      },
      error: () => {},
    });
  }

  // ----- Common slots -----

  onFindCommonSlots(contactIds: number[]): void {
    const { from, to } = this.getCurrentRange();
    this.commonSlotsContactNames = contactIds
      .map(id => this.activeContacts.get(id)?.name ?? '')
      .filter(Boolean);

    this.availabilityService.loadCommonSlots(from, to, contactIds).subscribe({
      next: res => {
        this.commonSlotsData = res.data;
        this.commonSlotsActive = true;
        this.overlayContactBlocks = this.commonSlotsToOverlayBlocks(res.data);
      },
      error: () => {},
    });
  }

  private commonSlotsToOverlayBlocks(data: Record<string, CommonSlot[]>): ContactOverlayBlock[] {
    const result: ContactOverlayBlock[] = [];
    let fakeId = -1;
    for (const [date, slots] of Object.entries(data)) {
      for (const slot of slots) {
        const fakeBlock: AvailabilityBlock = {
          id: fakeId--,
          user_id: 0,
          date,
          start_time: slot.start,
          end_time: slot.end,
          type: 'free',
          label: 'Hueco comun',
        };
        result.push({ block: fakeBlock, color: '#22c55e', contactName: 'Hueco comun' });
      }
    }
    return result;
  }

  onExitCommonSlots(): void {
    this.commonSlotsActive = false;
    this.commonSlotsContactNames = [];
    this.commonSlotsData = {};
    this.reloadContactOverlayBlocksForCurrentView();
  }

  // ----- Block editor -----

  onBlockClicked(block: AvailabilityBlock): void {
    this.editorBlock = block;
    this.editorInitialDate = '';
    this.editorInitialStart = '';
    this.editorInitialEnd = '';
    this.editorVisible = true;
  }

  onSlotSelected(slot: { date: Date; startTime: string; endTime: string }): void {
    this.editorBlock = null;
    this.editorInitialDate = toDateStr(slot.date);
    this.editorInitialStart = slot.startTime;
    this.editorInitialEnd = slot.endTime;
    this.editorVisible = true;
  }

  closeEditor(): void {
    this.editorVisible = false;
    this.editorBlock = null;
  }

  onSaveBlock(payload: CreateBlockPayload): void {
    this.availabilityService.createBlock(payload).subscribe({
      next: () => {
        this.closeEditor();
        this.reloadCurrentView();
      },
      error: () => {
        // Error handled silently; editor remains open
      },
    });
  }

  onUpdateBlock(ev: { id: number; payload: CreateBlockPayload }): void {
    this.availabilityService.updateBlock(ev.id, ev.payload).subscribe({
      next: () => {
        this.closeEditor();
        this.reloadCurrentView();
      },
      error: () => {},
    });
  }

  onDeleteBlock(id: number): void {
    this.availabilityService.deleteBlock(id).subscribe({
      next: () => {
        this.closeEditor();
        this.reloadCurrentView();
      },
      error: () => {},
    });
  }
}
