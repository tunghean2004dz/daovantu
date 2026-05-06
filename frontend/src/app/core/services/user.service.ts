import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminUserResponse, ApiResponse, PagedResponse, RoleResponse, UserProfileResponse, UserSummaryResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  me(): Observable<UserProfileResponse> {
    return this.http.get<ApiResponse<UserProfileResponse>>(`${this.apiBaseUrl}/users/me`).pipe(map((response) => response.data));
  }

  updateMe(payload: { fullName: string; phone: string }): Observable<UserProfileResponse> {
    return this.http.put<ApiResponse<UserProfileResponse>>(`${this.apiBaseUrl}/users/me`, payload).pipe(map((response) => response.data));
  }

  listUsers(): Observable<UserSummaryResponse[]> {
    return this.http.get<ApiResponse<UserSummaryResponse[]>>(`${this.apiBaseUrl}/users`).pipe(map((response) => response.data));
  }

  listUsersPaged(params: { page: number; size: number; keyword?: string }): Observable<PagedResponse<AdminUserResponse>> {
    let httpParams = new HttpParams()
      .set('page', String(params.page))
      .set('size', String(params.size));
    if (params.keyword?.trim()) {
      httpParams = httpParams.set('keyword', params.keyword.trim());
    }
    return this.http
      .get<ApiResponse<PagedResponse<AdminUserResponse>>>(`${this.apiBaseUrl}/users/paged`, { params: httpParams })
      .pipe(map((response) => response.data));
  }

  listRoles(): Observable<RoleResponse[]> {
    return this.http.get<ApiResponse<RoleResponse[]>>(`${this.apiBaseUrl}/roles`).pipe(map((response) => response.data));
  }

  createRole(payload: { code: string; name: string; description: string | null; permissionCodes: string[] }): Observable<RoleResponse> {
    return this.http.post<ApiResponse<RoleResponse>>(`${this.apiBaseUrl}/roles`, payload).pipe(map((response) => response.data));
  }

  updateRole(roleId: string, payload: { code: string; name: string; description: string | null; permissionCodes: string[] }): Observable<RoleResponse> {
    return this.http.put<ApiResponse<RoleResponse>>(`${this.apiBaseUrl}/roles/${roleId}`, payload).pipe(map((response) => response.data));
  }

  deleteRole(roleId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/roles/${roleId}`).pipe(map(() => void 0));
  }

  assignRoles(userId: string, roleCodes: string[]): Observable<UserSummaryResponse> {
    return this.http.put<ApiResponse<UserSummaryResponse>>(`${this.apiBaseUrl}/users/${userId}/roles`, { roleCodes }).pipe(map((response) => response.data));
  }

  updateUserByAdmin(
    userId: string,
    payload: { fullName: string; phone: string; status: string; roleCodes: string[] }
  ): Observable<AdminUserResponse> {
    return this.http.put<ApiResponse<AdminUserResponse>>(`${this.apiBaseUrl}/users/${userId}`, payload).pipe(map((response) => response.data));
  }
}
