import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-common-slots',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (active) {
      <div class="flex items-center gap-3 px-4 py-3 bg-green-50 border border-green-200 rounded-xl mb-4">
        <!-- Pulsing dot -->
        <span class="relative flex h-2.5 w-2.5 shrink-0">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-600"></span>
        </span>

        <!-- Label -->
        <span class="flex-1 text-sm font-medium text-green-800">
          Mostrando huecos comunes con:
          <span class="font-semibold">{{ contactNames.join(', ') }}</span>
        </span>

        <!-- Exit button -->
        <button
          (click)="onExit()"
          class="shrink-0 text-xs font-semibold text-green-700 hover:text-green-900 bg-green-100 hover:bg-green-200 px-3 py-1.5 rounded-lg transition-colors duration-150"
        >
          Salir
        </button>
      </div>
    }
  `,
})
export class CommonSlotsComponent {
  @Input() active = false;
  @Input() contactNames: string[] = [];

  @Output() exit = new EventEmitter<void>();

  onExit(): void {
    this.exit.emit();
  }
}
