import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActivityResponse,
  ApiResponse,
  CustomerContactResponse,
  CustomerResponse,
  CustomerSummaryResponse,
  IdentityDocumentResponse,
  PassengerProfileResponse
} from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  listCustomers(): Observable<CustomerSummaryResponse[]> {
    return this.http.get<ApiResponse<CustomerSummaryResponse[]>>(`${this.apiBaseUrl}/customers`).pipe(map((response) => response.data));
  }

  getCustomer(customerId: string): Observable<CustomerResponse> {
    return this.http.get<ApiResponse<CustomerResponse>>(`${this.apiBaseUrl}/customers/${customerId}`).pipe(map((response) => response.data));
  }

  createCustomer(payload: { userId?: string | null; dob?: string | null; gender?: string | null; address?: string | null }): Observable<CustomerResponse> {
    return this.http.post<ApiResponse<CustomerResponse>>(`${this.apiBaseUrl}/customers`, payload).pipe(map((response) => response.data));
  }

  updateCustomer(customerId: string, payload: { userId?: string | null; dob?: string | null; gender?: string | null; address?: string | null }): Observable<CustomerResponse> {
    return this.http.put<ApiResponse<CustomerResponse>>(`${this.apiBaseUrl}/customers/${customerId}`, payload).pipe(map((response) => response.data));
  }

  createContact(customerId: string, payload: { type: string; value: string; isPrimary: boolean }): Observable<CustomerContactResponse> {
    return this.http.post<ApiResponse<CustomerContactResponse>>(`${this.apiBaseUrl}/customers/${customerId}/contacts`, payload).pipe(map((response) => response.data));
  }

  updateContact(customerId: string, contactId: string, payload: { type: string; value: string; isPrimary: boolean }): Observable<CustomerContactResponse> {
    return this.http.put<ApiResponse<CustomerContactResponse>>(`${this.apiBaseUrl}/customers/${customerId}/contacts/${contactId}`, payload).pipe(map((response) => response.data));
  }

  deleteContact(customerId: string, contactId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/customers/${customerId}/contacts/${contactId}`).pipe(map(() => void 0));
  }

  createDocument(customerId: string, payload: {
    docType: string;
    docNo: string;
    issueDate?: string | null;
    issuePlace?: string | null;
    expiryDate?: string | null;
    imageUrl?: string | null;
  }): Observable<IdentityDocumentResponse> {
    return this.http.post<ApiResponse<IdentityDocumentResponse>>(`${this.apiBaseUrl}/customers/${customerId}/documents`, payload).pipe(map((response) => response.data));
  }

  updateDocument(customerId: string, documentId: string, payload: {
    docType: string;
    docNo: string;
    issueDate?: string | null;
    issuePlace?: string | null;
    expiryDate?: string | null;
    imageUrl?: string | null;
  }): Observable<IdentityDocumentResponse> {
    return this.http.put<ApiResponse<IdentityDocumentResponse>>(`${this.apiBaseUrl}/customers/${customerId}/documents/${documentId}`, payload).pipe(map((response) => response.data));
  }

  verifyDocument(customerId: string, documentId: string): Observable<IdentityDocumentResponse> {
    return this.http.post<ApiResponse<IdentityDocumentResponse>>(`${this.apiBaseUrl}/customers/${customerId}/documents/${documentId}/verify`, {}).pipe(map((response) => response.data));
  }

  deleteDocument(customerId: string, documentId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/customers/${customerId}/documents/${documentId}`).pipe(map(() => void 0));
  }

  createPassenger(customerId: string, payload: { fullName: string; dob?: string | null; gender?: string | null; note?: string | null }): Observable<PassengerProfileResponse> {
    return this.http.post<ApiResponse<PassengerProfileResponse>>(`${this.apiBaseUrl}/customers/${customerId}/passengers`, payload).pipe(map((response) => response.data));
  }

  updatePassenger(customerId: string, passengerId: string, payload: { fullName: string; dob?: string | null; gender?: string | null; note?: string | null }): Observable<PassengerProfileResponse> {
    return this.http.put<ApiResponse<PassengerProfileResponse>>(`${this.apiBaseUrl}/customers/${customerId}/passengers/${passengerId}`, payload).pipe(map((response) => response.data));
  }

  deletePassenger(customerId: string, passengerId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiBaseUrl}/customers/${customerId}/passengers/${passengerId}`).pipe(map(() => void 0));
  }

  listActivities(customerId: string): Observable<ActivityResponse[]> {
    return this.http.get<ApiResponse<ActivityResponse[]>>(`${this.apiBaseUrl}/customers/${customerId}/activities`).pipe(map((response) => response.data));
  }
}
