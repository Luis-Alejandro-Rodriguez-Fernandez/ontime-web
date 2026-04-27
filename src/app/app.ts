import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './layout/navbar.component';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent],
  template: `
    @if (auth.isAuthenticated()) {
      <app-navbar />
      <main class="pt-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <router-outlet />
      </main>
    } @else {
      <router-outlet />
    }
  `,
})
export class App {
  constructor(public auth: AuthService) {}
}
