import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { ContactService } from '../core/contact.service';
import { ContactRequest, User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';

type Tab = 'contacts' | 'received' | 'sent';

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [CommonModule, FormsModule, AvatarComponent],
  template: `
    <div class="max-w-2xl mx-auto py-10 px-4">
      <h1 class="text-2xl font-bold text-gray-800 mb-6">Contactos</h1>

      <!-- Search bar -->
      <div class="relative mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          name="search"
          [(ngModel)]="searchQuery"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Buscar usuarios..."
          class="w-full rounded-xl border border-gray-300 pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      <!-- Search results -->
      @if (searchQuery.trim() && searchResults.length > 0) {
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
          <div class="px-4 py-3 border-b border-gray-100">
            <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Resultados de búsqueda</p>
          </div>
          @for (user of searchResults; track user.id) {
            <div class="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors duration-150">
              <div class="flex items-center gap-3">
                <app-avatar [url]="user.avatar_url" [name]="user.name" [size]="40" />
                <div>
                  <p class="text-sm font-medium text-gray-800">{{ user.name }}</p>
                  <p class="text-xs text-gray-400">{{ user.email }}</p>
                </div>
              </div>
              <button
                (click)="sendRequest(user)"
                [disabled]="sendingRequestIds.has(user.id)"
                class="text-xs font-semibold bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg transition-colors duration-200"
              >
                @if (sendingRequestIds.has(user.id)) {
                  Enviando...
                } @else {
                  Enviar solicitud
                }
              </button>
            </div>
          }
        </div>
      }

      @if (searchQuery.trim() && searchResults.length === 0 && !searchLoading) {
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 px-4 py-6 text-center text-sm text-gray-400">
          No se encontraron usuarios.
        </div>
      }

      <!-- Tabs -->
      <div class="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6">
        <button
          (click)="setTab('contacts')"
          [class]="tabClass('contacts')"
        >
          Mis contactos
          @if (contacts.length > 0) {
            <span class="ml-1.5 bg-primary-100 text-primary-700 text-xs font-bold px-1.5 py-0.5 rounded-full">{{ contacts.length }}</span>
          }
        </button>
        <button
          (click)="setTab('received')"
          [class]="tabClass('received')"
        >
          Recibidas
          @if (receivedRequests.length > 0) {
            <span class="ml-1.5 bg-red-100 text-red-600 text-xs font-bold px-1.5 py-0.5 rounded-full">{{ receivedRequests.length }}</span>
          }
        </button>
        <button
          (click)="setTab('sent')"
          [class]="tabClass('sent')"
        >
          Enviadas
        </button>
      </div>

      <!-- Tab content -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        <!-- My contacts tab -->
        @if (activeTab === 'contacts') {
          @if (contacts.length === 0) {
            <div class="px-4 py-12 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p class="text-sm text-gray-400">Aún no tienes contactos.</p>
              <p class="text-xs text-gray-300 mt-1">Busca usuarios arriba para agregar contactos.</p>
            </div>
          } @else {
            @for (contact of contacts; track contact.id) {
              <div class="flex items-center justify-between px-4 py-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 transition-colors duration-150">
                <div class="flex items-center gap-3">
                  <app-avatar [url]="contact.avatar_url" [name]="contact.name" [size]="42" />
                  <div>
                    <p class="text-sm font-medium text-gray-800">{{ contact.name }}</p>
                    <p class="text-xs text-gray-400">{{ contact.email }}</p>
                  </div>
                </div>
                <button
                  (click)="removeContact(contact)"
                  class="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 font-medium px-3 py-1.5 rounded-lg transition-colors duration-200"
                >
                  Eliminar
                </button>
              </div>
            }
          }
        }

        <!-- Received requests tab -->
        @if (activeTab === 'received') {
          @if (receivedRequests.length === 0) {
            <div class="px-4 py-12 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              <p class="text-sm text-gray-400">No tienes solicitudes recibidas.</p>
            </div>
          } @else {
            @for (req of receivedRequests; track req.id) {
              <div class="flex items-center justify-between px-4 py-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 transition-colors duration-150">
                <div class="flex items-center gap-3">
                  <app-avatar [url]="req.sender.avatar_url" [name]="req.sender.name" [size]="42" />
                  <div>
                    <p class="text-sm font-medium text-gray-800">{{ req.sender.name }}</p>
                    <p class="text-xs text-gray-400">{{ req.sender.email }}</p>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button
                    (click)="respondToRequest(req, 'accepted')"
                    class="text-xs font-semibold bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg transition-colors duration-200"
                  >
                    Aceptar
                  </button>
                  <button
                    (click)="respondToRequest(req, 'rejected')"
                    class="text-xs font-semibold bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg transition-colors duration-200"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            }
          }
        }

        <!-- Sent requests tab -->
        @if (activeTab === 'sent') {
          @if (sentRequests.length === 0) {
            <div class="px-4 py-12 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              <p class="text-sm text-gray-400">No has enviado solicitudes.</p>
            </div>
          } @else {
            @for (req of sentRequests; track req.id) {
              <div class="flex items-center justify-between px-4 py-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 transition-colors duration-150">
                <div class="flex items-center gap-3">
                  <app-avatar [url]="req.receiver.avatar_url" [name]="req.receiver.name" [size]="42" />
                  <div>
                    <p class="text-sm font-medium text-gray-800">{{ req.receiver.name }}</p>
                    <p class="text-xs text-gray-400">{{ req.receiver.email }}</p>
                  </div>
                </div>
                <span class="text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  Pendiente
                </span>
              </div>
            }
          }
        }

      </div>
    </div>
  `,
})
export class ContactsComponent implements OnInit, OnDestroy {
  activeTab: Tab = 'contacts';
  contacts: User[] = [];
  receivedRequests: ContactRequest[] = [];
  sentRequests: ContactRequest[] = [];

  searchQuery = '';
  searchResults: User[] = [];
  searchLoading = false;
  sendingRequestIds = new Set<number>();

  private searchSubject = new Subject<string>();
  private subs: Subscription[] = [];

  constructor(private contactService: ContactService) {}

  ngOnInit(): void {
    this.contactService.loadContacts();
    this.contactService.loadReceivedRequests();
    this.contactService.loadSentRequests();

    this.subs.push(
      this.contactService.contacts$().subscribe(c => this.contacts = c),
      this.contactService.receivedRequests$().subscribe(r => this.receivedRequests = r),
      this.contactService.sentRequests$().subscribe(s => this.sentRequests = s),
      this.searchSubject.pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(query => {
          if (!query.trim()) {
            this.searchResults = [];
            return of({ data: [] as User[] });
          }
          this.searchLoading = true;
          return this.contactService.searchUsers(query);
        }),
      ).subscribe({
        next: res => {
          this.searchResults = res.data;
          this.searchLoading = false;
        },
        error: () => {
          this.searchResults = [];
          this.searchLoading = false;
        },
      }),
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  onSearchChange(query: string): void {
    if (!query.trim()) {
      this.searchResults = [];
    }
    this.searchSubject.next(query);
  }

  setTab(tab: Tab): void {
    this.activeTab = tab;
  }

  tabClass(tab: Tab): string {
    const base = 'flex-1 text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200';
    return tab === this.activeTab
      ? `${base} bg-white text-primary-600 shadow-sm`
      : `${base} text-gray-500 hover:text-gray-700`;
  }

  sendRequest(user: User): void {
    this.sendingRequestIds.add(user.id);
    this.contactService.sendRequest(user.id).subscribe({
      next: () => {
        this.sendingRequestIds.delete(user.id);
        this.contactService.loadSentRequests();
        this.searchResults = this.searchResults.filter(u => u.id !== user.id);
      },
      error: () => {
        this.sendingRequestIds.delete(user.id);
      },
    });
  }

  respondToRequest(req: ContactRequest, status: 'accepted' | 'rejected'): void {
    this.contactService.respondToRequest(req.id, status).subscribe({
      next: () => {
        this.contactService.loadReceivedRequests();
        if (status === 'accepted') {
          this.contactService.loadContacts();
        }
      },
      error: () => {},
    });
  }

  removeContact(contact: User): void {
    this.contactService.removeContact(contact.id).subscribe({
      next: () => this.contactService.loadContacts(),
      error: () => {},
    });
  }
}
