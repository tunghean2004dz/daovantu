import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, LocationCodeResponse, LocationResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  listLocations(): Observable<LocationResponse[]> {
    return this.http.get<ApiResponse<LocationResponse[]>>(`${this.apiBaseUrl}/locations`).pipe(map((response) => response.data));
  }

  createLocation(payload: { name: string; locationType: string; country: string; city: string; status: string }): Observable<LocationResponse> {
    return this.http.post<ApiResponse<LocationResponse>>(`${this.apiBaseUrl}/locations`, payload).pipe(map((response) => response.data));
  }

  updateLocation(locationId: string, payload: { name: string; locationType: string; country: string; city: string; status: string }): Observable<LocationResponse> {
    return this.http.put<ApiResponse<LocationResponse>>(`${this.apiBaseUrl}/locations/${locationId}`, payload).pipe(map((response) => response.data));
  }

  deleteLocation(locationId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/locations/${locationId}`).pipe(map(() => void 0));
  }

  createCode(locationId: string, payload: { codeType: string; codeValue: string }): Observable<LocationCodeResponse> {
    return this.http.post<ApiResponse<LocationCodeResponse>>(`${this.apiBaseUrl}/locations/${locationId}/codes`, payload).pipe(map((response) => response.data));
  }

  updateCode(locationId: string, codeId: string, payload: { codeType: string; codeValue: string }): Observable<LocationCodeResponse> {
    return this.http.put<ApiResponse<LocationCodeResponse>>(`${this.apiBaseUrl}/locations/${locationId}/codes/${codeId}`, payload).pipe(map((response) => response.data));
  }

  deleteCode(locationId: string, codeId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/locations/${locationId}/codes/${codeId}`).pipe(map(() => void 0));
  }
}
