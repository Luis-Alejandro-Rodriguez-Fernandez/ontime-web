import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should store token after login', () => {
    service.login('test@example.com', 'password').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/login`);
    req.flush({ user: { id: 1, name: 'Test', email: 'test@example.com', avatar_url: null }, token: 'abc123' });
    expect(localStorage.getItem('auth_token')).toBe('abc123');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('should clear token after logout', () => {
    service.login('test@example.com', 'password').subscribe();
    const loginReq = httpMock.expectOne(`${environment.apiUrl}/login`);
    loginReq.flush({ user: { id: 1, name: 'Test', email: 'test@example.com', avatar_url: null }, token: 'abc123' });

    service.logout().subscribe();
    const logoutReq = httpMock.expectOne(`${environment.apiUrl}/logout`);
    logoutReq.flush({ message: 'Logged out' });
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('should return current user', () => {
    service.login('test@example.com', 'password').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/login`);
    req.flush({ user: { id: 1, name: 'Test', email: 'test@example.com', avatar_url: null }, token: 'abc123' });
    const user = service.currentUser();
    expect(user).toBeTruthy();
    expect(user!.name).toBe('Test');
  });
});
