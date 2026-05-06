import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, TripImageResponse, TripResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  listTrips(): Observable<TripResponse[]> {
    return this.http.get<ApiResponse<TripResponse[]>>(`${this.apiBaseUrl}/trips`).pipe(map((response) => response.data));
  }

  searchTrips(filters: { from?: string; to?: string; date?: string; type?: string }): Observable<TripResponse[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params = params.set(key, value);
      }
    });
    return this.http.get<ApiResponse<TripResponse[]>>(`${this.apiBaseUrl}/trips/search`, { params }).pipe(map((response) => response.data));
  }

  createTrip(payload: {
    providerId: string;
    tripType: string;
    fromLocationId: string;
    toLocationId: string;
    departureTime: string;
    arrivalTime: string;
    price: number;
    status: string;
  }): Observable<TripResponse> {
    return this.http.post<ApiResponse<TripResponse>>(`${this.apiBaseUrl}/trips`, payload).pipe(map((response) => response.data));
  }

  updateTrip(tripId: string, payload: {
    providerId: string;
    tripType: string;
    fromLocationId: string;
    toLocationId: string;
    departureTime: string;
    arrivalTime: string;
    price: number;
    status: string;
  }): Observable<TripResponse> {
    return this.http.put<ApiResponse<TripResponse>>(`${this.apiBaseUrl}/trips/${tripId}`, payload).pipe(map((response) => response.data));
  }

  deleteTrip(tripId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/trips/${tripId}`).pipe(map(() => void 0));
  }

  uploadTripImage(tripId: string, file: File, displayOrder?: number | null): Observable<TripImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    if (displayOrder !== undefined && displayOrder !== null && Number.isFinite(displayOrder)) {
      formData.append('displayOrder', String(displayOrder));
    }
    return this.http.post<ApiResponse<TripImageResponse>>(`${this.apiBaseUrl}/trips/${tripId}/images`, formData)
      .pipe(map((response) => response.data));
  }

  deleteTripImage(tripId: string, imageId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/trips/${tripId}/images/${imageId}`).pipe(map(() => void 0));
  }
}
