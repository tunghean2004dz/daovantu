import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TripRealtimeEvent } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  subscribeToTrips(): Observable<TripRealtimeEvent> {
    return new Observable<TripRealtimeEvent>((subscriber) => {
      const source = new EventSource(environment.realtimeTripsUrl);

      source.addEventListener('trip-event', (event) => {
        subscriber.next(JSON.parse((event as MessageEvent).data) as TripRealtimeEvent);
      });

      source.addEventListener('connected', (event) => {
        subscriber.next(JSON.parse((event as MessageEvent).data) as TripRealtimeEvent);
      });

      source.onerror = (error) => {
        subscriber.error(error);
        source.close();
      };

      return () => source.close();
    });
  }
}
