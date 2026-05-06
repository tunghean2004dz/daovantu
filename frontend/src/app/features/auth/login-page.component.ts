import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { SessionService } from '../../core/services/session.service';
import { AppIconComponent } from '../../shared/ui/app-icon.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppIconComponent, TranslateModule],
  template: `
    <section class="auth-shell">
      <article class="shell-card auth-aside">
        <span class="auth-kicker">
          <app-icon name="sparkles" [size]="16"></app-icon>
          {{ 'auth.login.aside.kicker' | translate }}
        </span>
        <div class="auth-summary">
          <h1>{{ 'auth.login.aside.title' | translate }}</h1>
          <p class="subtle">
            {{ 'auth.login.aside.subtitle' | translate }}
          </p>
        </div>

        <ul class="auth-points">
          <li>
            <app-icon name="admin" [size]="16"></app-icon>
            <span>{{ 'auth.login.aside.points.roles' | translate }}</span>
          </li>
          <li>
            <app-icon name="trips" [size]="16"></app-icon>
            <span>{{ 'auth.login.aside.points.trips' | translate }}</span>
          </li>
          <li>
            <app-icon name="customers" [size]="16"></app-icon>
            <span>{{ 'auth.login.aside.points.customers' | translate }}</span>
          </li>
        </ul>

        <ul class="info-list">
          <li>
            <strong>{{ 'auth.login.demo.admin' | translate }}</strong>
            <code>admin&#64;tingbox.local / Admin&#64;12345</code>
          </li>
          <li>
            <strong>{{ 'auth.login.demo.user' | translate }}</strong>
            <code>user&#64;tingbox.local / User&#64;12345</code>
          </li>
        </ul>
      </article>

      <article class="shell-card auth-form-card">
        <div class="auth-summary">
          <span class="eyebrow">{{ 'auth.common.kicker' | translate }}</span>
          <h2>{{ 'auth.signIn' | translate }}</h2>
          <p class="subtle">{{ 'auth.login.subtitle' | translate }}</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid" novalidate>
          <label>
            {{ 'auth.fields.email' | translate }}
            <div class="input-shell">
              <app-icon name="account" [size]="16"></app-icon>
              <input type="email" formControlName="email" [placeholder]="'auth.placeholders.email' | translate">
            </div>
            <span class="field-error" *ngIf="form.controls.email.invalid && form.controls.email.touched">{{ 'auth.errors.emailInvalid' | translate }}</span>
          </label>

          <label>
            {{ 'auth.fields.password' | translate }}
            <div class="input-shell">
              <app-icon name="login" [size]="16"></app-icon>
              <input type="password" formControlName="password" [placeholder]="'auth.placeholders.password' | translate">
            </div>
            <span class="field-error" *ngIf="form.controls.password.invalid && form.controls.password.touched">{{ 'auth.errors.passwordRequired' | translate }}</span>
          </label>

          <button class="primary-button" type="submit" [disabled]="form.invalid || submitting">
            {{ (submitting ? 'auth.login.signingIn' : 'auth.signIn') | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>

        <div class="inline-actions">
          <a class="secondary-link" routerLink="/register">{{ 'auth.register.createAccount' | translate }}</a>
          <a class="ghost-button" routerLink="/forgot-password">{{ 'auth.forgotPassword' | translate }}</a>
        </div>
      </article>
    </section>
  `
})
export class LoginPageComponent {
  submitting = false;
  message = '';
  error = '';

  readonly form = new FormGroup({
    email: new FormControl('admin@tingbox.local', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('Admin@12345', { nonNullable: true, validators: [Validators.required] })
  });

  constructor(
    private readonly authService: AuthService,
    private readonly session: SessionService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly translate: TranslateService
  ) {}

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    this.message = '';
    this.error = '';

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (session) => {
        this.session.setSession(session);
        this.message = this.translate.instant('auth.login.success');
        const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/account';
        void this.router.navigateByUrl(redirectTo);
      },
      error: (errorResponse) => {
        this.error = errorResponse?.error?.message ?? this.translate.instant('auth.login.error');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      }
    });
  }
}
