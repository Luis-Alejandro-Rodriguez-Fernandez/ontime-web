export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
}

export interface ContactRequest {
  id: number;
  sender: User;
  receiver: User;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
}

export interface AvailabilityBlock {
  id: number;
  user_id: number;
  date: string;
  start_time: string;
  end_time: string;
  type: 'busy' | 'free';
  label: string | null;
}

export interface AppNotification {
  id: number;
  type: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface CreateBlockPayload {
  date: string;
  start_time: string;
  end_time: string;
  type: 'busy' | 'free';
  label?: string;
}

export interface CommonSlot {
  start: string;
  end: string;
}
