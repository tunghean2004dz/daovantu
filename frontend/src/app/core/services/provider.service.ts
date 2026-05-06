import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, ProviderEndpointResponse, ProviderResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class ProviderService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  listProviders(): Observable<ProviderResponse[]> {
    return this.http.get<ApiResponse<ProviderResponse[]>>(`${this.apiBaseUrl}/providers`).pipe(map((response) => response.data));
  }

  createProvider(payload: { name: string; taxCode: string; phone: string; email: string; address: string; status: string }): Observable<ProviderResponse> {
    return this.http.post<ApiResponse<ProviderResponse>>(`${this.apiBaseUrl}/providers`, payload).pipe(map((response) => response.data));
  }

  updateProvider(providerId: string, payload: { name: string; taxCode: string; phone: string; email: string; address: string; status: string }): Observable<ProviderResponse> {
    return this.http.put<ApiResponse<ProviderResponse>>(`${this.apiBaseUrl}/providers/${providerId}`, payload).pipe(map((response) => response.data));
  }

  deleteProvider(providerId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/providers/${providerId}`).pipe(map(() => void 0));
  }

  createEndpoint(providerId: string, payload: { endpointType: string; baseUrl: string; authConfig: string; status: string }): Observable<ProviderEndpointResponse> {
    return this.http.post<ApiResponse<ProviderEndpointResponse>>(`${this.apiBaseUrl}/providers/${providerId}/endpoints`, payload).pipe(map((response) => response.data));
  }

  updateEndpoint(providerId: string, endpointId: string, payload: { endpointType: string; baseUrl: string; authConfig: string; status: string }): Observable<ProviderEndpointResponse> {
    return this.http.put<ApiResponse<ProviderEndpointResponse>>(`${this.apiBaseUrl}/providers/${providerId}/endpoints/${endpointId}`, payload).pipe(map((response) => response.data));
  }

  deleteEndpoint(providerId: string, endpointId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/providers/${providerId}/endpoints/${endpointId}`).pipe(map(() => void 0));
  }
}
