import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { BookedTripResponse, TripResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly storageKey = 'tingbox-booked-trips';
  private readonly bookedTripsSubject = new BehaviorSubject<BookedTripResponse[]>(this.readFromStorage());

  readonly bookedTrips$ = this.bookedTripsSubject.asObservable();

  listBookedTrips(): BookedTripResponse[] {
    return this.bookedTripsSubject.value;
  }

  countBookedTrips(): number {
    return this.bookedTripsSubject.value.length;
  }

  isBooked(tripId: string): boolean {
    return this.bookedTripsSubject.value.some((item) => item.tripId === tripId);
  }

  bookTrip(trip: TripResponse): { created: boolean } {
    const current = this.bookedTripsSubject.value;
    if (current.some((item) => item.tripId === trip.id)) {
      return { created: false };
    }

    const nextItem: BookedTripResponse = {
      tripId: trip.id,
      providerName: trip.provider.name,
      fromLocationName: trip.fromLocation.name,
      toLocationName: trip.toLocation.name,
      departureTime: trip.departureTime,
      arrivalTime: trip.arrivalTime,
      price: trip.price,
      status: trip.status,
      bookedAt: new Date().toISOString()
    };

    const next = [nextItem, ...current];
    this.commit(next);
    return { created: true };
  }

  cancelBookedTrip(tripId: string): boolean {
    const current = this.bookedTripsSubject.value;
    const next = current.filter((item) => item.tripId !== tripId);
    if (next.length === current.length) {
      return false;
    }
    this.commit(next);
    return true;
  }

  private commit(items: BookedTripResponse[]): void {
    this.bookedTripsSubject.next(items);
    this.writeToStorage(items);
  }

  private readFromStorage(): BookedTripResponse[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter((item) => item && typeof item.tripId === 'string');
    } catch {
      return [];
    }
  }

  private writeToStorage(items: BookedTripResponse[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch {
      // Ignore storage errors.
    }
  }
}

