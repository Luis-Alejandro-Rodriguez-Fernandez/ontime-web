import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, AvatarComponent],
  template: `
    <div class="max-w-lg mx-auto py-10 px-4">
      <h1 class="text-2xl font-bold text-gray-800 mb-8">Mi perfil</h1>

      @if (successMsg) {
        <div class="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {{ successMsg }}
        </div>
      }

      @if (errorMsg) {
        <div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {{ errorMsg }}
        </div>
      }

      <!-- Avatar section -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Foto de perfil</h2>
        <div class="flex items-center gap-5">
          <app-avatar [url]="currentUser?.avatar_url ?? null" [name]="currentUser?.name ?? ''" [size]="72" />
          <div>
            <label
              for="avatar-input"
              class="cursor-pointer inline-block bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors duration-200"
            >
              @if (avatarLoading) {
                Subiendo...
              } @else {
                Cambiar avatar
              }
            </label>
            <input
              id="avatar-input"
              type="file"
              accept="image/*"
              class="hidden"
              (change)="onAvatarChange($event)"
              [disabled]="avatarLoading"
            />
            <p class="text-xs text-gray-400 mt-1">JPG, PNG o GIF. Max 2 MB.</p>
          </div>
        </div>
      </div>

      <!-- Name / email section -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Información personal</h2>

        <div class="mb-4">
          <label for="name" class="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
          <input
            id="name"
            type="text"
            name="name"
            [(ngModel)]="name"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Tu nombre"
          />
        </div>

        <div class="mb-6">
          <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
          <input
            id="email"
            type="email"
            name="email"
            [value]="currentUser?.email ?? ''"
            readonly
            class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed"
          />
        </div>

        <button
          type="button"
          (click)="saveName()"
          [disabled]="nameLoading"
          class="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors duration-200"
        >
          @if (nameLoading) {
            Guardando...
          } @else {
            Guardar cambios
          }
        </button>
      </div>
    </div>
  `,
})
export class ProfileComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  name = '';
  nameLoading = false;
  avatarLoading = false;
  successMsg = '';
  errorMsg = '';

  private sub?: Subscription;

  constructor(private api: ApiService, private authService: AuthService) {}

  ngOnInit(): void {
    this.sub = this.authService.currentUser$().subscribe(user => {
      this.currentUser = user;
      if (user && !this.name) {
        this.name = user.name;
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  saveName(): void {
    if (!this.name.trim()) {
      this.showError('El nombre no puede estar vacío.');
      return;
    }
    this.nameLoading = true;
    this.clearMessages();
    this.api.put<{ data: User }>('/me', { name: this.name.trim() }).subscribe({
      next: res => {
        this.authService.updateUser(res.data);
        this.nameLoading = false;
        this.showSuccess('Nombre actualizado correctamente.');
      },
      error: err => {
        this.nameLoading = false;
        this.showError(err?.error?.message ?? 'Error al guardar el nombre. Intenta de nuevo.');
      },
    });
  }

  onAvatarChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    this.avatarLoading = true;
    this.clearMessages();
    this.api.upload<{ data: User }>('/me/avatar', formData).subscribe({
      next: res => {
        this.authService.updateUser(res.data);
        this.avatarLoading = false;
        this.showSuccess('Avatar actualizado correctamente.');
        // Reset file input
        input.value = '';
      },
      error: err => {
        this.avatarLoading = false;
        this.showError(err?.error?.message ?? 'Error al subir el avatar. Intenta de nuevo.');
        input.value = '';
      },
    });
  }

  private showSuccess(msg: string): void {
    this.successMsg = msg;
    this.errorMsg = '';
    setTimeout(() => { this.successMsg = ''; }, 4000);
  }

  private showError(msg: string): void {
    this.errorMsg = msg;
    this.successMsg = '';
    setTimeout(() => { this.errorMsg = ''; }, 5000);
  }

  private clearMessages(): void {
    this.successMsg = '';
    this.errorMsg = '';
  }
}
