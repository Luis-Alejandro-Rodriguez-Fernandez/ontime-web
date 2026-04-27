import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (url) {
      <img
        [src]="url"
        [alt]="name"
        [style.width.px]="size"
        [style.height.px]="size"
        class="rounded-full object-cover ring-2 ring-white"
      />
    } @else {
      <div
        [style.width.px]="size"
        [style.height.px]="size"
        [style.font-size.px]="size * 0.38"
        class="rounded-full bg-primary-600 text-white flex items-center justify-center font-semibold ring-2 ring-white select-none"
      >
        {{ initials }}
      </div>
    }
  `,
})
export class AvatarComponent {
  @Input() url: string | null = null;
  @Input() name = '';
  @Input() size = 36;

  get initials(): string {
    return this.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  }
}
