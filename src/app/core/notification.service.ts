import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, interval, Subscription } from 'rxjs';
import { ApiService } from './api.service';
import { AppNotification, PaginationMeta } from './models';

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private unreadCount = new BehaviorSubject<number>(0);
  private notifications = new BehaviorSubject<AppNotification[]>([]);
  private pollSub: Subscription | null = null;

  constructor(private api: ApiService) {}

  unreadCount$(): Observable<number> { return this.unreadCount.asObservable(); }
  notifications$(): Observable<AppNotification[]> { return this.notifications.asObservable(); }

  startPolling(): void {
    this.fetchUnreadCount();
    this.pollSub = interval(30000).subscribe(() => this.fetchUnreadCount());
  }
  stopPolling(): void { this.pollSub?.unsubscribe(); this.pollSub = null; }

  fetchUnreadCount(): void {
    this.api.get<{ count: number }>('/notifications/unread-count').subscribe(res => this.unreadCount.next(res.count));
  }
  loadNotifications(): void {
    this.api.get<{ data: AppNotification[]; meta: PaginationMeta }>('/notifications').subscribe(res => this.notifications.next(res.data));
  }
  markAsRead(id: number): Observable<unknown> { return this.api.put(`/notifications/${id}/read`, {}); }
  markAllAsRead(): Observable<unknown> { return this.api.put('/notifications/read-all', {}); }

  ngOnDestroy(): void { this.stopPolling(); }
}
