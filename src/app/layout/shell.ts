import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthApi } from '../data/auth.api';
import { BottomNav } from './bottom-nav';
import { SideNav } from './side-nav';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, BottomNav, SideNav],
  template: `
    <div class="min-h-dvh bg-stone-100 md:flex">
      <div class="hidden self-start md:sticky md:top-0 md:block">
        <app-side-nav (logout)="exit()" />
      </div>
      <div class="min-w-0 flex-1">
        <router-outlet />
      </div>
      <div class="md:hidden">
        <app-bottom-nav />
      </div>
    </div>
  `,
})
export class Shell {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);

  exit() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
