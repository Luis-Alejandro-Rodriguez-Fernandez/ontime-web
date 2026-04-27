import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AvailabilityBlock, CreateBlockPayload } from '../core/models';

@Component({
  selector: 'app-block-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (visible) {
      <!-- Backdrop -->
      <div
        class="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4"
        (click)="onBackdropClick($event)"
      >
        <!-- Modal -->
        <div
          class="bg-white rounded-2xl shadow-xl w-full max-w-md z-50"
          (click)="$event.stopPropagation()"
        >
          <!-- Modal header -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 class="text-lg font-semibold text-gray-800">
              {{ block ? 'Editar bloque' : 'Nuevo bloque' }}
            </h2>
            <button
              (click)="onClose()"
              class="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Cerrar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Form -->
          <div class="px-6 py-5 space-y-5">

            <!-- Type selector -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
              <div class="flex gap-3">
                <button
                  type="button"
                  (click)="blockType = 'free'"
                  class="flex-1 py-2.5 rounded-xl font-semibold text-sm border-2 transition-all duration-200"
                  [class.border-green-500]="blockType === 'free'"
                  [class.bg-green-50]="blockType === 'free'"
                  [class.text-green-700]="blockType === 'free'"
                  [class.border-gray-200]="blockType !== 'free'"
                  [class.text-gray-500]="blockType !== 'free'"
                >
                  Libre
                </button>
                <button
                  type="button"
                  (click)="blockType = 'busy'"
                  class="flex-1 py-2.5 rounded-xl font-semibold text-sm border-2 transition-all duration-200"
                  [class.border-red-400]="blockType === 'busy'"
                  [class.bg-red-50]="blockType === 'busy'"
                  [class.text-red-700]="blockType === 'busy'"
                  [class.border-gray-200]="blockType !== 'busy'"
                  [class.text-gray-500]="blockType !== 'busy'"
                >
                  Ocupado
                </button>
              </div>
            </div>

            <!-- Date -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5" for="block-date">Fecha</label>
              <input
                id="block-date"
                type="date"
                [(ngModel)]="blockDate"
                name="block-date"
                class="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <!-- Time range -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5" for="block-start">Inicio</label>
                <input
                  id="block-start"
                  type="time"
                  [(ngModel)]="blockStart"
                  name="block-start"
                  class="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5" for="block-end">Fin</label>
                <input
                  id="block-end"
                  type="time"
                  [(ngModel)]="blockEnd"
                  name="block-end"
                  class="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            <!-- Optional label -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5" for="block-label">Etiqueta <span class="text-gray-400 font-normal">(opcional)</span></label>
              <input
                id="block-label"
                type="text"
                [(ngModel)]="blockLabel"
                name="block-label"
                placeholder="Ej: Reunión de equipo"
                class="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <!-- Validation error -->
            @if (errorMessage) {
              <div class="rounded-xl bg-red-50 border border-red-200 px-4 py-3">
                <p class="text-sm text-red-600">{{ errorMessage }}</p>
              </div>
            }
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-3 px-6 py-4 border-t border-gray-100">
            @if (block) {
              <button
                type="button"
                (click)="onDelete()"
                class="text-sm font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors duration-200 mr-auto"
              >
                Eliminar
              </button>
            }
            <button
              type="button"
              (click)="onClose()"
              class="text-sm font-semibold text-gray-500 hover:text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              (click)="onSave()"
              class="text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-lg transition-colors duration-200"
            >
              Guardar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BlockEditorComponent implements OnChanges {
  @Input() visible = false;
  @Input() block: AvailabilityBlock | null = null;
  @Input() initialDate = '';
  @Input() initialStartTime = '';
  @Input() initialEndTime = '';

  @Output() save = new EventEmitter<CreateBlockPayload>();
  @Output() update = new EventEmitter<{ id: number; payload: CreateBlockPayload }>();
  @Output() delete = new EventEmitter<number>();
  @Output() close = new EventEmitter<void>();

  blockDate = '';
  blockStart = '';
  blockEnd = '';
  blockType: 'busy' | 'free' = 'free';
  blockLabel = '';
  errorMessage = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.errorMessage = '';
      if (this.block) {
        // Edit mode — populate from existing block
        this.blockDate = this.block.date;
        this.blockStart = this.block.start_time.slice(0, 5);
        this.blockEnd = this.block.end_time.slice(0, 5);
        this.blockType = this.block.type;
        this.blockLabel = this.block.label ?? '';
      } else {
        // Create mode — populate from initial values
        this.blockDate = this.initialDate;
        this.blockStart = this.initialStartTime;
        this.blockEnd = this.initialEndTime;
        this.blockType = 'free';
        this.blockLabel = '';
      }
    }
  }

  private validate(): boolean {
    this.errorMessage = '';

    if (!this.blockDate) {
      this.errorMessage = 'La fecha es obligatoria.';
      return false;
    }
    if (!this.blockStart) {
      this.errorMessage = 'La hora de inicio es obligatoria.';
      return false;
    }
    if (!this.blockEnd) {
      this.errorMessage = 'La hora de fin es obligatoria.';
      return false;
    }
    if (this.blockStart >= this.blockEnd) {
      this.errorMessage = 'La hora de inicio debe ser anterior a la hora de fin.';
      return false;
    }
    return true;
  }

  private buildPayload(): CreateBlockPayload {
    return {
      date: this.blockDate,
      start_time: this.blockStart,
      end_time: this.blockEnd,
      type: this.blockType,
      ...(this.blockLabel.trim() ? { label: this.blockLabel.trim() } : {}),
    };
  }

  onSave(): void {
    if (!this.validate()) return;
    const payload = this.buildPayload();
    if (this.block) {
      this.update.emit({ id: this.block.id, payload });
    } else {
      this.save.emit(payload);
    }
  }

  onDelete(): void {
    if (this.block) {
      this.delete.emit(this.block.id);
    }
  }

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
