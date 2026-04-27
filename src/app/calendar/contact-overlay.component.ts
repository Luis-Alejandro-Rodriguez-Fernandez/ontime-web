import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { ContactService } from '../core/contact.service';
import { AvatarComponent } from '../shared/avatar.component';
import { User } from '../core/models';

const COLOR_PALETTE = [
  '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4',
  '#10b981', '#6366f1', '#ef4444', '#84cc16',
  '#14b8a6', '#f97316',
];

export interface ContactToggleEvent {
  contactId: number;
  color: string;
  name: string;
  selected: boolean;
}

@Component({
  selector: 'app-contact-overlay',
  standalone: true,
  imports: [CommonModule, AvatarComponent],
  template: `
    <!-- Backdrop -->
    @if (open) {
      <div
        class="fixed inset-0 z-30 bg-black/20"
        (click)="close()"
      ></div>
    }

    <!-- Side panel -->
    <div
      class="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-40 flex flex-col transition-transform duration-300"
      [class.translate-x-0]="open"
      [class.translate-x-full]="!open"
    >
      <!-- Header -->
      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h2 class="text-base font-semibold text-gray-800">Contactos</h2>
        <button
          (click)="close()"
          class="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
          aria-label="Cerrar panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Contact list -->
      <div class="flex-1 overflow-y-auto py-3">
        @if (contacts.length === 0) {
          <p class="text-sm text-gray-400 text-center mt-8 px-5">No tienes contactos aún.</p>
        }
        @for (contact of contacts; track contact.id; let i = $index) {
          <div class="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
            <!-- Color dot -->
            <span
              class="w-3 h-3 rounded-full shrink-0"
              [style.background-color]="colorFor(i)"
            ></span>

            <!-- Avatar -->
            <app-avatar
              [url]="contact.avatar_url"
              [name]="contact.name"
              [size]="32"
            />

            <!-- Name -->
            <span class="flex-1 text-sm text-gray-700 truncate">{{ contact.name }}</span>

            <!-- Toggle switch -->
            <label class="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                class="sr-only peer"
                [checked]="isSelected(contact.id)"
                (change)="onToggle(contact, i, $event)"
              />
              <div
                class="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer
                       peer-checked:after:translate-x-full peer-checked:after:border-white
                       after:content-[''] after:absolute after:top-[2px] after:left-[2px]
                       after:bg-white after:border-gray-300 after:border after:rounded-full
                       after:h-4 after:w-4 after:transition-all peer-checked:bg-violet-500"
              ></div>
            </label>
          </div>
        }
      </div>

      <!-- Footer -->
      <div class="px-5 py-4 border-t border-gray-100">
        <button
          (click)="onFindCommonSlots()"
          [disabled]="selectedIds.size === 0"
          class="w-full py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200"
          [class.bg-violet-600]="selectedIds.size > 0"
          [class.text-white]="selectedIds.size > 0"
          [class.hover:bg-violet-700]="selectedIds.size > 0"
          [class.bg-gray-100]="selectedIds.size === 0"
          [class.text-gray-400]="selectedIds.size === 0"
          [class.cursor-not-allowed]="selectedIds.size === 0"
        >
          Buscar hueco comun
        </button>
      </div>
    </div>
  `,
})
export class ContactOverlayComponent implements OnInit, OnDestroy {
  @Input() open = false;

  @Output() openChange = new EventEmitter<boolean>();
  @Output() contactsToggled = new EventEmitter<ContactToggleEvent>();
  @Output() findCommonSlots = new EventEmitter<number[]>();

  contacts: User[] = [];
  selectedIds = new Set<number>();

  private sub: Subscription | null = null;

  constructor(private contactService: ContactService) {}

  ngOnInit(): void {
    this.sub = this.contactService.contacts$().subscribe(c => {
      this.contacts = c;
    });
    this.contactService.loadContacts();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  colorFor(index: number): string {
    return COLOR_PALETTE[index % COLOR_PALETTE.length];
  }

  isSelected(contactId: number): boolean {
    return this.selectedIds.has(contactId);
  }

  onToggle(contact: User, index: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedIds.add(contact.id);
    } else {
      this.selectedIds.delete(contact.id);
    }
    this.contactsToggled.emit({
      contactId: contact.id,
      color: this.colorFor(index),
      name: contact.name,
      selected: checked,
    });
  }

  onFindCommonSlots(): void {
    if (this.selectedIds.size === 0) return;
    this.findCommonSlots.emit(Array.from(this.selectedIds));
  }

  close(): void {
    this.openChange.emit(false);
  }
}
