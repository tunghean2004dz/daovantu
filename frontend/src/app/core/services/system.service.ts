import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HealthResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class SystemService {
  constructor(private readonly http: HttpClient) {}

  health(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>('/actuator/health');
  }
}
