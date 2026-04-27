import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AvailabilityBlock, CommonSlot, CreateBlockPayload } from './models';

@Injectable({ providedIn: 'root' })
export class AvailabilityService {
  private blocks = new BehaviorSubject<AvailabilityBlock[]>([]);
  private contactBlocks = new BehaviorSubject<Record<number, AvailabilityBlock[]>>({});

  constructor(private api: ApiService) {}

  blocks$(): Observable<AvailabilityBlock[]> { return this.blocks.asObservable(); }
  contactBlocks$(): Observable<Record<number, AvailabilityBlock[]>> { return this.contactBlocks.asObservable(); }

  loadBlocks(from: string, to: string): void {
    this.api.get<{ data: AvailabilityBlock[] }>('/availability', { from, to }).subscribe(res => this.blocks.next(res.data));
  }

  createBlock(payload: CreateBlockPayload): Observable<{ data: AvailabilityBlock }> {
    return this.api.post<{ data: AvailabilityBlock }>('/availability', payload);
  }
  updateBlock(id: number, payload: CreateBlockPayload): Observable<{ data: AvailabilityBlock }> {
    return this.api.put<{ data: AvailabilityBlock }>(`/availability/${id}`, payload);
  }
  deleteBlock(id: number): Observable<unknown> {
    return this.api.delete(`/availability/${id}`);
  }

  loadContactBlocks(from: string, to: string, contactIds: number[]): Observable<{ data: Record<number, AvailabilityBlock[]> }> {
    return this.api.get<{ data: Record<number, AvailabilityBlock[]> }>('/contacts/availability', {
      from, to, 'contact_ids[]': contactIds.map(String),
    });
  }
  setContactBlocks(blocks: Record<number, AvailabilityBlock[]>): void { this.contactBlocks.next(blocks); }

  loadCommonSlots(from: string, to: string, contactIds: number[]): Observable<{ data: Record<string, CommonSlot[]> }> {
    return this.api.get<{ data: Record<string, CommonSlot[]> }>('/contacts/availability/common', {
      from, to, 'contact_ids[]': contactIds.map(String),
    });
  }
}
