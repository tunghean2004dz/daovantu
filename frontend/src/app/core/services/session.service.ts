import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthSessionResponse, UserProfileResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly accessTokenKey = 'tingbox_access_token';
  private readonly refreshTokenKey = 'tingbox_refresh_token';
  private readonly userKey = 'tingbox_user';

  private readonly userState = new BehaviorSubject<UserProfileResponse | null>(this.readUser());
  readonly user$ = this.userState.asObservable();

  get user(): UserProfileResponse | null {
    if (!this.isAuthenticated) {
      return null;
    }
    return this.userState.value;
  }

  get accessToken(): string | null {
    return this.readStorage(this.accessTokenKey);
  }

  get refreshToken(): string | null {
    return this.readStorage(this.refreshTokenKey);
  }

  get isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  get isAdmin(): boolean {
    const roles = this.user?.roles;
    return Array.isArray(roles) && roles.includes('ROLE_ADMIN');
  }

  setSession(session: AuthSessionResponse): void {
    this.writeStorage(this.accessTokenKey, session.tokens.accessToken);
    this.writeStorage(this.refreshTokenKey, session.tokens.refreshToken);
    this.writeStorage(this.userKey, JSON.stringify(session.user));
    this.userState.next(session.user);
  }

  updateUser(user: UserProfileResponse): void {
    this.writeStorage(this.userKey, JSON.stringify(user));
    this.userState.next(user);
  }

  clear(): void {
    this.removeStorage(this.accessTokenKey);
    this.removeStorage(this.refreshTokenKey);
    this.removeStorage(this.userKey);
    this.userState.next(null);
  }

  private readUser(): UserProfileResponse | null {
    const accessToken = this.readStorage(this.accessTokenKey);
    if (!accessToken) {
      this.removeStorage(this.userKey);
      return null;
    }

    const rawValue = this.readStorage(this.userKey);
    if (!rawValue) {
      return null;
    }

    try {
      const parsed = JSON.parse(rawValue) as Partial<UserProfileResponse>;
      if (!parsed || !Array.isArray(parsed.roles)) {
        this.removeStorage(this.userKey);
        return null;
      }
      return parsed as UserProfileResponse;
    } catch {
      this.removeStorage(this.userKey);
      return null;
    }
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage write errors (private mode or blocked storage).
    }
  }

  private removeStorage(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage remove errors (private mode or blocked storage).
    }
  }
}
