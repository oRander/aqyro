import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from './core/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    @if (toast.message()) { <div class="toast" role="status">{{ toast.message() }}</div> }
  `,
})
export class App {
  toast = inject(Toast);
}
