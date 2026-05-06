import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { AccountPageComponent } from './features/account/account-page.component';
import { ActivatePageComponent } from './features/auth/activate-page.component';
import { ForgotResetPageComponent } from './features/auth/forgot-reset-page.component';
import { LoginPageComponent } from './features/auth/login-page.component';
import { RegisterPageComponent } from './features/auth/register-page.component';
import { AdminPageComponent } from './features/admin/admin-page.component';
import { CustomerPageComponent } from './features/customer/customer-page.component';
import { HomePageComponent } from './features/home/home-page.component';
import { SupportPageComponent } from './features/support/support-page.component';
import { TripPageComponent } from './features/trip/trip-page.component';

export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'register', component: RegisterPageComponent },
  { path: 'activate', component: ActivatePageComponent },
  { path: 'forgot-password', component: ForgotResetPageComponent },
  { path: 'account', component: AccountPageComponent, canActivate: [authGuard] },
  { path: 'support', component: SupportPageComponent, canActivate: [authGuard] },
  { path: 'customer', component: CustomerPageComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminPageComponent, canActivate: [adminGuard] },
  { path: 'trips', component: TripPageComponent },
  { path: '**', redirectTo: '' }
];
