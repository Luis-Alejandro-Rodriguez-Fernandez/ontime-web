import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResponse, User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private user$ = new BehaviorSubject<User | null>(null);
  private tokenKey = 'auth_token';

  constructor(private api: ApiService) {
    if (this.getToken()) this.loadUser();
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/login', { email, password }).pipe(
      tap(response => { this.setToken(response.token); this.user$.next(response.user); })
    );
  }

  register(name: string, email: string, password: string, passwordConfirmation: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/register', {
      name, email, password, password_confirmation: passwordConfirmation,
    }).pipe(
      tap(response => { this.setToken(response.token); this.user$.next(response.user); })
    );
  }

  logout(): Observable<unknown> {
    return this.api.post('/logout', {}).pipe(
      tap(() => { this.clearToken(); this.user$.next(null); })
    );
  }

  currentUser(): User | null { return this.user$.value; }
  currentUser$(): Observable<User | null> { return this.user$.asObservable(); }
  isAuthenticated(): boolean { return !!this.getToken(); }
  getToken(): string | null { return localStorage.getItem(this.tokenKey); }
  updateUser(user: User): void { this.user$.next(user); }

  private setToken(token: string): void { localStorage.setItem(this.tokenKey, token); }
  private clearToken(): void { localStorage.removeItem(this.tokenKey); }
  private loadUser(): void {
    this.api.get<{ data: User }>('/me').subscribe({
      next: response => this.user$.next(response.data),
      error: () => this.clearToken(),
    });
  }
}
