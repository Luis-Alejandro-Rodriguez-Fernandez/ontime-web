import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';
import { NotificationDropdownComponent } from '../notifications/notification-dropdown.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, AvatarComponent, NotificationDropdownComponent],
  template: `
    <nav class="fixed top-0 inset-x-0 z-40 bg-white border-b border-gray-200 shadow-sm h-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">

        <!-- Logo -->
        <a routerLink="/calendar" class="text-xl font-bold text-primary-600 tracking-tight">
          OnTime
        </a>

        <!-- Center nav links -->
        <div class="flex items-center gap-1">
          <a
            routerLink="/calendar"
            routerLinkActive="bg-primary-50 text-primary-600 font-semibold"
            [routerLinkActiveOptions]="{ exact: false }"
            class="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors duration-200"
          >
            Calendario
          </a>
          <a
            routerLink="/contacts"
            routerLinkActive="bg-primary-50 text-primary-600 font-semibold"
            [routerLinkActiveOptions]="{ exact: false }"
            class="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors duration-200"
          >
            Contactos
          </a>
        </div>

        <!-- Right section: notifications + avatar dropdown -->
        <div class="flex items-center gap-2">
          <app-notification-dropdown />

          <!-- Avatar / user dropdown -->
          <div class="relative">
            <button
              (click)="toggleUserMenu()"
              class="flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-primary-300 transition-all duration-200 focus:outline-none"
              aria-label="Menú de usuario"
            >
              <app-avatar [url]="currentUser?.avatar_url ?? null" [name]="currentUser?.name ?? ''" [size]="36" />
            </button>

            @if (userMenuOpen) {
              <div class="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg ring-1 ring-black ring-opacity-5 z-50 py-1">
                <div class="px-4 py-3 border-b border-gray-100">
                  <p class="text-sm font-semibold text-gray-800 truncate">{{ currentUser?.name }}</p>
                  <p class="text-xs text-gray-400 truncate">{{ currentUser?.email }}</p>
                </div>
                <a
                  routerLink="/profile"
                  (click)="closeUserMenu()"
                  class="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                >
                  <!-- Person icon -->
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                  Perfil
                </a>
                <button
                  (click)="logout()"
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150"
                >
                  <!-- Logout icon -->
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                  </svg>
                  Cerrar sesión
                </button>
              </div>
            }
          </div>
        </div>
      </div>
    </nav>
  `,
})
export class NavbarComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  userMenuOpen = false;

  private sub?: Subscription;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.sub = this.authService.currentUser$().subscribe(user => {
      this.currentUser = user;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  logout(): void {
    this.userMenuOpen = false;
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('app-navbar')) {
      this.userMenuOpen = false;
    }
  }
}
