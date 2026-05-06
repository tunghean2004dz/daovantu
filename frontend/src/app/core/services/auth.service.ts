import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthSessionResponse, OtpDispatchResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  login(payload: { email: string; password: string }): Observable<AuthSessionResponse> {
    return this.http.post<ApiResponse<AuthSessionResponse>>(`${this.apiBaseUrl}/auth/login`, payload).pipe(map((response) => response.data));
  }

  register(payload: { fullName: string; email: string; phone: string; password: string }): Observable<OtpDispatchResponse> {
    return this.http.post<ApiResponse<OtpDispatchResponse>>(`${this.apiBaseUrl}/auth/register`, payload).pipe(map((response) => response.data));
  }

  activate(payload: { email: string; otpCode: string }): Observable<OtpDispatchResponse> {
    return this.http.post<ApiResponse<OtpDispatchResponse>>(`${this.apiBaseUrl}/auth/activate`, payload).pipe(map((response) => response.data));
  }

  forgotPassword(payload: { email: string }): Observable<OtpDispatchResponse> {
    return this.http.post<ApiResponse<OtpDispatchResponse>>(`${this.apiBaseUrl}/auth/forgot-password`, payload).pipe(map((response) => response.data));
  }

  resetPassword(payload: { email: string; otpCode: string; newPassword: string }): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.apiBaseUrl}/auth/reset-password`, payload).pipe(map(() => void 0));
  }

  changePassword(payload: { currentPassword: string; newPassword: string }): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.apiBaseUrl}/auth/change-password`, payload).pipe(map(() => void 0));
  }
}
