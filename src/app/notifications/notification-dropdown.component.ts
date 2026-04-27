import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { NotificationService } from '../core/notification.service';
import { AppNotification } from '../core/models';

@Component({
  selector: 'app-notification-dropdown',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative">
      <button
        (click)="toggleDropdown()"
        class="relative p-2 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none transition-colors duration-200"
        aria-label="Notificaciones"
      >
        <!-- Bell icon -->
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        @if (unreadCount > 0) {
          <span class="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white font-bold leading-none">
            {{ unreadCount > 9 ? '9+' : unreadCount }}
          </span>
        }
      </button>

      @if (isOpen) {
        <div class="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg ring-1 ring-black ring-opacity-5 z-50 flex flex-col max-h-96">
          <!-- Header -->
          <div class="px-4 py-3 border-b border-gray-100 flex items-center justify-between shrink-0">
            <p class="text-sm font-semibold text-gray-700">Notificaciones</p>
            @if (unreadCount > 0) {
              <span class="text-xs bg-red-100 text-red-600 font-bold px-2 py-0.5 rounded-full">{{ unreadCount }} sin leer</span>
            }
          </div>

          <!-- Notifications list -->
          <div class="overflow-y-auto flex-1">
            @if (notifications.length === 0) {
              <div class="px-4 py-8 text-center text-sm text-gray-400">
                Sin notificaciones
              </div>
            } @else {
              @for (notif of notifications; track notif.id) {
                <button
                  type="button"
                  (click)="onNotificationClick(notif)"
                  class="w-full flex items-start gap-3 px-4 py-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 transition-colors duration-150 text-left"
                  [class.bg-blue-50]="!notif.read_at"
                >
                  <!-- Unread dot -->
                  <div class="mt-1.5 shrink-0">
                    @if (!notif.read_at) {
                      <span class="block h-2 w-2 rounded-full bg-primary-500"></span>
                    } @else {
                      <span class="block h-2 w-2 rounded-full bg-transparent"></span>
                    }
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-gray-700 leading-snug" [class.font-medium]="!notif.read_at">
                      {{ notificationText(notif) }}
                    </p>
                    <p class="text-xs text-gray-400 mt-0.5">{{ relativeTime(notif.created_at) }}</p>
                  </div>
                </button>
              }
            }
          </div>

          <!-- Footer -->
          @if (notifications.length > 0) {
            <div class="px-4 py-3 border-t border-gray-100 shrink-0">
              <button
                type="button"
                (click)="markAllAsRead()"
                class="w-full text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors duration-150"
              >
                Marcar todas como leidas
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class NotificationDropdownComponent implements OnInit, OnDestroy {
  isOpen = false;
  unreadCount = 0;
  notifications: AppNotification[] = [];

  private subs: Subscription[] = [];

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    this.notificationService.startPolling();
    this.subs.push(
      this.notificationService.unreadCount$().subscribe(count => this.unreadCount = count),
      this.notificationService.notifications$().subscribe(notifs => this.notifications = notifs),
    );
  }

  ngOnDestroy(): void {
    this.notificationService.stopPolling();
    this.subs.forEach(s => s.unsubscribe());
  }

  toggleDropdown(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.notificationService.loadNotifications();
    }
  }

  close(): void {
    this.isOpen = false;
  }

  onNotificationClick(notif: AppNotification): void {
    if (!notif.read_at) {
      this.notificationService.markAsRead(notif.id).subscribe({
        next: () => {
          notif.read_at = new Date().toISOString();
          this.notificationService.fetchUnreadCount();
        },
        error: () => {},
      });
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(n => {
          if (!n.read_at) n.read_at = new Date().toISOString();
        });
        this.notificationService.fetchUnreadCount();
      },
      error: () => {},
    });
  }

  notificationText(notif: AppNotification): string {
    const data = notif.data as Record<string, string>;
    switch (notif.type) {
      case 'contact_request':
        return `${data['sender_name'] ?? 'Alguien'} te ha enviado una solicitud de contacto`;
      case 'contact_accepted':
        return `${data['contact_name'] ?? 'Un contacto'} ha aceptado tu solicitud`;
      default:
        return 'Nueva notificacion';
    }
  }

  relativeTime(dateStr: string): string {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60000);
    const diffH = Math.floor(diffMin / 60);
    const diffD = Math.floor(diffH / 24);

    if (diffMin < 1) return 'ahora';
    if (diffMin < 60) return `hace ${diffMin} min`;
    if (diffH < 24) return `hace ${diffH}h`;
    return `hace ${diffD}d`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('app-notification-dropdown')) {
      this.isOpen = false;
    }
  }
}
