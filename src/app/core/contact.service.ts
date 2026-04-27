import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ContactRequest, User } from './models';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private contacts = new BehaviorSubject<User[]>([]);
  private receivedRequests = new BehaviorSubject<ContactRequest[]>([]);
  private sentRequests = new BehaviorSubject<ContactRequest[]>([]);

  constructor(private api: ApiService) {}

  contacts$(): Observable<User[]> { return this.contacts.asObservable(); }
  receivedRequests$(): Observable<ContactRequest[]> { return this.receivedRequests.asObservable(); }
  sentRequests$(): Observable<ContactRequest[]> { return this.sentRequests.asObservable(); }

  loadContacts(): void {
    this.api.get<{ data: User[] }>('/contacts').subscribe(res => this.contacts.next(res.data));
  }
  loadReceivedRequests(): void {
    this.api.get<{ data: ContactRequest[] }>('/contacts/requests').subscribe(res => this.receivedRequests.next(res.data));
  }
  loadSentRequests(): void {
    this.api.get<{ data: ContactRequest[] }>('/contacts/requests/sent').subscribe(res => this.sentRequests.next(res.data));
  }

  sendRequest(receiverId: number): Observable<{ data: ContactRequest }> {
    return this.api.post<{ data: ContactRequest }>('/contacts/requests', { receiver_id: receiverId });
  }
  respondToRequest(requestId: number, status: 'accepted' | 'rejected'): Observable<{ data: ContactRequest }> {
    return this.api.put<{ data: ContactRequest }>(`/contacts/requests/${requestId}`, { status });
  }
  removeContact(contactId: number): Observable<unknown> {
    return this.api.delete(`/contacts/${contactId}`);
  }
  searchUsers(query: string): Observable<{ data: User[] }> {
    return this.api.get<{ data: User[] }>('/users/search', { q: query });
  }
}
