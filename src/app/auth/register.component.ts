import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-md p-8">
        <h1 class="text-3xl font-bold text-center text-primary-600 mb-2">OnTime</h1>
        <p class="text-center text-gray-500 mb-8">Crea tu cuenta</p>

        @if (error) {
          <div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
            {{ error }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" #registerForm="ngForm" novalidate>
          <div class="mb-4">
            <label for="name" class="block text-sm font-medium text-gray-700 mb-1">
              Nombre completo
            </label>
            <input
              id="name"
              type="text"
              name="name"
              [(ngModel)]="name"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Tu nombre"
            />
          </div>

          <div class="mb-4">
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              name="email"
              [(ngModel)]="email"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="tu@correo.com"
            />
          </div>

          <div class="mb-4">
            <label for="password" class="block text-sm font-medium text-gray-700 mb-1">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              name="password"
              [(ngModel)]="password"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <div class="mb-6">
            <label for="passwordConfirm" class="block text-sm font-medium text-gray-700 mb-1">
              Confirmar contraseña
            </label>
            <input
              id="passwordConfirm"
              type="password"
              name="passwordConfirm"
              [(ngModel)]="passwordConfirm"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading"
            class="w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors duration-200"
          >
            @if (loading) {
              Creando cuenta...
            } @else {
              Crear cuenta
            }
          </button>
        </form>

        <p class="text-center text-sm text-gray-500 mt-6">
          ¿Ya tienes cuenta?
          <a routerLink="/login" class="text-primary-600 hover:text-primary-700 font-medium">
            Inicia sesión
          </a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  name = '';
  email = '';
  password = '';
  passwordConfirm = '';
  error = '';
  loading = false;

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    if (!this.name || !this.email || !this.password || !this.passwordConfirm) {
      this.error = 'Por favor completa todos los campos.';
      return;
    }
    if (this.password !== this.passwordConfirm) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }
    if (this.password.length < 8) {
      this.error = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }
    this.error = '';
    this.loading = true;
    this.authService.register(this.name, this.email, this.password, this.passwordConfirm).subscribe({
      next: () => this.router.navigate(['/calendar']),
      error: (err) => {
        this.loading = false;
        const apiErrors = err?.error?.errors;
        if (apiErrors) {
          const messages = Object.values(apiErrors as Record<string, string[]>).flat();
          this.error = messages.join(' ');
        } else {
          this.error = err?.error?.message ?? 'Error al registrar. Intenta de nuevo.';
        }
      },
    });
  }
}
