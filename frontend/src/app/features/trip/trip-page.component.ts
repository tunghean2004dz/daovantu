import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription, finalize } from 'rxjs';
import { BookedTripResponse, TripRealtimeEvent, TripResponse } from '../../core/models/app.models';
import { BookingService } from '../../core/services/booking.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { SessionService } from '../../core/services/session.service';
import { TripService } from '../../core/services/trip.service';
import { getErrorMessage } from '../../core/utils/api.util';
import { translateEnumValue } from '../../core/utils/enum-label.util';
import { AppIconComponent } from '../../shared/ui/app-icon.component';

@Component({
  selector: 'app-trip-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AppIconComponent, TranslateModule],
  template: `
    <section class="stack-grid">
      <section class="metric-grid">
        <article class="shell-card metric-card">
          <span class="eyebrow">
            <app-icon name="trips" [size]="14"></app-icon>
            {{ 'trip.metrics.inventory' | translate }}
          </span>
          <strong class="metric-value">{{ trips.length }}</strong>
          <p class="subtle">{{ 'trip.metrics.inventorySubtitle' | translate }}</p>
        </article>

        <article class="shell-card metric-card">
          <span class="eyebrow">
            <app-icon name="sparkles" [size]="14"></app-icon>
            {{ 'trip.metrics.realtime' | translate }}
          </span>
          <strong class="metric-value">{{ (connected ? 'trip.metrics.live' : 'trip.metrics.retry') | translate }}</strong>
          <p class="subtle">
            {{ (connected ? 'trip.metrics.realtimeConnected' : 'trip.metrics.realtimeRetry') | translate }}
          </p>
        </article>

        <article class="shell-card metric-card">
          <span class="eyebrow">
            <app-icon name="command" [size]="14"></app-icon>
            {{ 'trip.metrics.filters' | translate }}
          </span>
          <strong class="metric-value">{{ (hasActiveFilters ? 'trip.metrics.on' : 'trip.metrics.off') | translate }}</strong>
          <p class="subtle">
            {{ (hasActiveFilters ? 'trip.metrics.filtered' : 'trip.metrics.unfiltered') | translate }}
          </p>
        </article>

        <article class="shell-card metric-card">
          <span class="eyebrow">
            <app-icon name="alert" [size]="14"></app-icon>
            {{ 'trip.metrics.events' | translate }}
          </span>
          <strong class="metric-value">{{ events.length }}</strong>
          <p class="subtle">{{ 'trip.metrics.eventsSubtitle' | translate }}</p>
        </article>
      </section>

      <article class="shell-card form-layout">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'trip.meta.kicker' | translate }}</span>
            <h1>{{ 'trip.meta.title' | translate }}</h1>
            <p class="subtle">
              {{ 'trip.meta.subtitle' | translate }}
            </p>
          </div>
          <div class="inline-actions">
            <button class="ghost-button" type="button" (click)="clearFilters()">{{ 'trip.actions.clearFilters' | translate }}</button>
            <button class="ghost-button" type="button" (click)="loadTrips()" [disabled]="loading">{{ 'common.reload' | translate }}</button>
          </div>
        </div>

        <form [formGroup]="searchForm" (ngSubmit)="search()" class="form-grid four-up">
          <label>
            {{ 'trip.search.from' | translate }}
            <input type="text" formControlName="from" placeholder="Hanoi">
          </label>
          <label>
            {{ 'trip.search.to' | translate }}
            <input type="text" formControlName="to" placeholder="Ho Chi Minh City">
          </label>
          <label>
            {{ 'trip.search.date' | translate }}
            <input type="date" formControlName="date">
          </label>
          <label>
            {{ 'trip.search.type' | translate }}
            <select formControlName="type">
              <option value="">{{ 'common.select' | translate }}</option>
              <option *ngFor="let option of tripTypeOptions" [value]="option">{{ tripTypeLabel(option) }}</option>
            </select>
          </label>
          <button class="primary-button span-4" type="submit" [disabled]="searching">
            {{ (searching ? 'trip.actions.searching' : 'trip.actions.search') | translate }}
          </button>
        </form>

        <p class="feedback error" *ngIf="error">{{ error }}</p>
        <p class="feedback success" *ngIf="bookingMessage">{{ bookingMessage }}</p>
      </article>

      <article class="shell-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'trip.booking.kicker' | translate }}</span>
            <h2>{{ 'trip.booking.title' | translate }}</h2>
            <p class="subtle">{{ 'trip.booking.subtitle' | translate }}</p>
          </div>
          <div class="inline-actions">
            <span class="status-chip success">{{ 'trip.booking.count' | translate:{ count: bookedTripsCount } }}</span>
            <button class="ghost-button" type="button" (click)="openBookedTrips()">{{ 'trip.booking.actions.openAccount' | translate }}</button>
          </div>
        </div>
      </article>

      <section class="dashboard-grid">
        <article class="shell-card">
          <div class="section-heading">
            <div>
              <span class="eyebrow">{{ 'trip.results.kicker' | translate }}</span>
              <h2>{{ 'trip.results.title' | translate }}</h2>
            </div>
            <span class="subtle">{{ 'trip.results.count' | translate:{ count: trips.length } }}</span>
          </div>

          <div class="info-list" *ngIf="loading">
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
          </div>

          <div class="table-wrap" *ngIf="!loading && trips.length; else emptyTrips">
            <table>
              <thead>
                <tr>
                  <th>{{ 'trip.results.table.provider' | translate }}</th>
                  <th>{{ 'trip.results.table.route' | translate }}</th>
                  <th>{{ 'trip.results.table.departure' | translate }}</th>
                  <th>{{ 'trip.results.table.arrival' | translate }}</th>
                  <th>{{ 'trip.results.table.price' | translate }}</th>
                  <th>{{ 'trip.results.table.status' | translate }}</th>
                  <th>{{ 'trip.booking.actions.column' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let trip of trips">
                  <td>{{ trip.provider.name }}</td>
                  <td>{{ trip.fromLocation.name }} -> {{ trip.toLocation.name }}</td>
                  <td>{{ trip.departureTime | date:'medium' }}</td>
                  <td>{{ trip.arrivalTime | date:'medium' }}</td>
                  <td>{{ trip.price | number:'1.0-2' }}</td>
                  <td><span class="status-chip" [ngClass]="statusToneClass(trip.status)">{{ statusLabel(trip.status) }}</span></td>
                  <td class="table-actions">
                    <button
                      class="primary-button"
                      type="button"
                      [disabled]="isBooked(trip.id)"
                      (click)="bookTrip(trip)"
                    >
                      {{ isBooked(trip.id) ? ('trip.booking.actions.booked' | translate) : ('trip.booking.actions.book' | translate) }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #emptyTrips>
            <div class="empty-state" *ngIf="!loading">
              <strong>{{ 'trip.results.empty.title' | translate }}</strong>
              <p class="subtle">{{ 'trip.results.empty.subtitle' | translate }}</p>
            </div>
          </ng-template>
        </article>

        <article class="shell-card">
          <div class="section-heading">
            <div>
              <span class="eyebrow">{{ 'trip.realtime.kicker' | translate }}</span>
              <h2>{{ 'trip.realtime.title' | translate }}</h2>
            </div>
            <span class="status-chip" [class.live]="connected">{{ (connected ? 'trip.realtime.connected' : 'trip.realtime.reconnecting') | translate }}</span>
          </div>

          <div class="timeline" *ngIf="events.length; else noEvents">
            <div class="timeline-item" *ngFor="let event of events">
              <strong>{{ activityLabel(event.action) }}</strong>
              <span>{{ event.trip?.fromLocation?.name || ('common.system' | translate) }} -> {{ event.trip?.toLocation?.name || ('trip.realtime.connected' | translate) }}</span>
              <time>{{ event.emittedAt | date:'mediumTime' }}</time>
            </div>
          </div>
          <ng-template #noEvents>
            <div class="empty-state">
              <strong>{{ 'trip.realtime.empty.title' | translate }}</strong>
              <p class="subtle">{{ 'trip.realtime.empty.subtitle' | translate }}</p>
            </div>
          </ng-template>
        </article>
      </section>

      <article class="shell-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'trip.booking.booked.kicker' | translate }}</span>
            <h2>{{ 'trip.booking.booked.title' | translate }}</h2>
            <p class="subtle">{{ 'trip.booking.booked.subtitle' | translate }}</p>
          </div>
          <button class="ghost-button" type="button" (click)="openBookedTrips()">
            {{ 'trip.booking.actions.openAccount' | translate }}
          </button>
        </div>

        <div class="table-wrap" *ngIf="bookedTrips.length; else emptyBookedTrips">
          <table>
            <thead>
              <tr>
                <th>{{ 'trip.booking.booked.table.route' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.provider' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.departure' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.price' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.status' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.bookedAt' | translate }}</th>
                <th>{{ 'trip.booking.booked.table.actions' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let bookedTrip of bookedTrips">
                <td>{{ bookedTrip.fromLocationName }} -> {{ bookedTrip.toLocationName }}</td>
                <td>{{ bookedTrip.providerName }}</td>
                <td>{{ bookedTrip.departureTime | date:'medium' }}</td>
                <td>{{ bookedTrip.price | number:'1.0-2' }}</td>
                <td><span class="status-chip" [ngClass]="statusToneClass(bookedTrip.status)">{{ statusLabel(bookedTrip.status) }}</span></td>
                <td>{{ bookedTrip.bookedAt | date:'medium' }}</td>
                <td class="table-actions">
                  <button class="ghost-button danger" type="button" (click)="cancelBookedTrip(bookedTrip)">
                    {{ 'trip.booking.actions.cancel' | translate }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #emptyBookedTrips>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'trip.booking.booked.empty.title' | translate }}</strong>
            <p class="subtle">{{ 'trip.booking.booked.empty.subtitle' | translate }}</p>
          </div>
        </ng-template>
      </article>
    </section>
  `
})
export class TripPageComponent implements OnInit, OnDestroy {
  trips: TripResponse[] = [];
  bookedTrips: BookedTripResponse[] = [];
  events: TripRealtimeEvent[] = [];
  connected = false;
  loading = false;
  searching = false;
  error = '';
  bookingMessage = '';
  bookedTripsCount = 0;
  private readonly bookedTripIds = new Set<string>();
  readonly tripTypeOptions = ['ONE_WAY', 'ROUND_TRIP', 'MULTI_CITY'];

  private realtimeSubscription?: Subscription;
  private bookingSubscription?: Subscription;
  private reconnectTimer?: number;

  readonly searchForm = new FormGroup({
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
    type: new FormControl('', { nonNullable: true })
  });

  constructor(
    public readonly session: SessionService,
    private readonly router: Router,
    private readonly tripService: TripService,
    private readonly bookingService: BookingService,
    private readonly realtimeService: RealtimeService,
    private readonly translate: TranslateService
  ) {}

  get hasActiveFilters(): boolean {
    const { from, to, date, type } = this.searchForm.getRawValue();
    return Boolean(from || to || date || type);
  }

  ngOnInit(): void {
    this.loadTrips();
    this.syncBookedTrips();
    this.bookingSubscription = this.bookingService.bookedTrips$.subscribe(() => {
      this.syncBookedTrips();
    });
    this.connectRealtime();
  }

  ngOnDestroy(): void {
    this.realtimeSubscription?.unsubscribe();
    this.bookingSubscription?.unsubscribe();
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
    }
  }

  loadTrips(): void {
    this.loading = true;
    this.error = '';

    this.tripService.listTrips()
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: (trips) => {
          this.trips = trips;
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('trip.errors.load'));
        }
      });
  }

  search(): void {
    this.searching = true;
    this.error = '';

    this.tripService.searchTrips(this.searchForm.getRawValue())
      .pipe(finalize(() => {
        this.searching = false;
      }))
      .subscribe({
        next: (trips) => {
          this.trips = trips;
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('trip.errors.search'));
        }
      });
  }

  clearFilters(): void {
    this.searchForm.reset({ from: '', to: '', date: '', type: '' });
    this.loadTrips();
  }

  isBooked(tripId: string): boolean {
    return this.bookedTripIds.has(tripId);
  }

  bookTrip(trip: TripResponse): void {
    this.bookingMessage = '';
    this.error = '';

    if (!this.session.isAuthenticated) {
      void this.router.navigate(['/login'], { queryParams: { redirectTo: '/trips' } });
      return;
    }

    const result = this.bookingService.bookTrip(trip);
    this.bookingMessage = this.translate.instant(result.created ? 'trip.booking.feedback.created' : 'trip.booking.feedback.duplicate');
    this.syncBookedTrips();
  }

  openBookedTrips(): void {
    void this.router.navigate(['/account'], { queryParams: { section: 'bookings' } });
  }

  cancelBookedTrip(bookedTrip: BookedTripResponse): void {
    this.error = '';
    const removed = this.bookingService.cancelBookedTrip(bookedTrip.tripId);
    if (!removed) {
      this.error = this.translate.instant('trip.booking.feedback.cancelError');
      return;
    }

    this.bookingMessage = this.translate.instant('trip.booking.feedback.cancelled');
    this.syncBookedTrips();
  }

  private connectRealtime(): void {
    this.realtimeSubscription?.unsubscribe();
    this.realtimeSubscription = this.realtimeService.subscribeToTrips().subscribe({
      next: (event) => {
        this.connected = true;
        if (event.action !== 'CONNECTED') {
          this.events = [event, ...this.events].slice(0, 10);
          this.loadTrips();
        }
      },
      error: () => {
        this.connected = false;
        if (this.reconnectTimer) {
          window.clearTimeout(this.reconnectTimer);
        }
        this.reconnectTimer = window.setTimeout(() => this.connectRealtime(), 3000);
      }
    });
  }

  private syncBookedTrips(): void {
    const booked = this.bookingService.listBookedTrips();
    this.bookedTrips = booked;
    this.bookedTripsCount = booked.length;
    this.bookedTripIds.clear();
    booked.forEach((item) => this.bookedTripIds.add(item.tripId));
  }

  tripTypeLabel(value: string): string {
    return translateEnumValue(this.translate, 'tripType', value);
  }

  statusLabel(value: string): string {
    return translateEnumValue(this.translate, 'status', value);
  }

  activityLabel(value: string): string {
    return translateEnumValue(this.translate, 'activity', value);
  }

  statusToneClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'ACTIVE' || normalized === 'COMPLETED' || normalized === 'UP') {
      return 'success';
    }

    if (normalized === 'CANCELLED' || normalized === 'DOWN' || normalized === 'REJECTED') {
      return 'danger';
    }

    return 'warning';
  }
}
