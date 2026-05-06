import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { provideI18n } from './app/core/i18n/i18n.provider';

function renderFatalError(error: unknown): void {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const pre = document.createElement('pre');
  pre.textContent = `Frontend runtime error\n${message}`;
  pre.style.position = 'fixed';
  pre.style.left = '16px';
  pre.style.right = '16px';
  pre.style.bottom = '16px';
  pre.style.zIndex = '2147483647';
  pre.style.maxHeight = '45vh';
  pre.style.overflow = 'auto';
  pre.style.margin = '0';
  pre.style.padding = '12px';
  pre.style.borderRadius = '8px';
  pre.style.background = '#111827';
  pre.style.color = '#f9fafb';
  pre.style.font = '12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  pre.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.35)';

  const old = document.getElementById('fatal-runtime-error');
  if (old) {
    old.remove();
  }
  pre.id = 'fatal-runtime-error';
  document.body.appendChild(pre);
}

window.addEventListener('error', (event) => {
  renderFatalError(event.error ?? event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  renderFatalError(event.reason);
});

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideI18n()
  ]
}).catch((error) => {
  console.error(error);
  renderFatalError(error);
});
