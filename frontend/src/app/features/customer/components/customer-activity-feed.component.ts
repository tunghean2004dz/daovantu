import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { ActivityResponse } from '../../../core/models/app.models';
import { CustomerService } from '../../../core/services/customer.service';
import { getErrorMessage } from '../../../core/utils/api.util';
import { translateEnumValue } from '../../../core/utils/enum-label.util';

@Component({
  selector: 'app-customer-activity-feed',
  standalone: true,
  imports: [CommonModule, TranslateModule, ReactiveFormsModule],
  templateUrl: './customer-activity-feed.component.html',
  styleUrl: './customer-activity-feed.component.scss'
})
export class CustomerActivityFeedComponent implements OnChanges {
  @Input() customerId: string | null = null;

  activities: ActivityResponse[] = [];
  loading = false;
  error = '';
  filterError = '';
  readonly filterForm = new FormGroup({
    action: new FormControl('', { nonNullable: true }),
    fromDate: new FormControl('', { nonNullable: true }),
    toDate: new FormControl('', { nonNullable: true })
  });

  constructor(
    private readonly customerService: CustomerService,
    private readonly translate: TranslateService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['customerId']) {
      this.loadActivities();
    }
  }

  reload(): void {
    this.loadActivities();
  }

  trackByActivityId(_: number, activity: ActivityResponse): string {
    return activity.id;
  }

  activityLabel(action: string): string {
    return translateEnumValue(this.translate, 'activity', action);
  }

  get filteredActivities(): ActivityResponse[] {
    const { action, fromDate, toDate } = this.filterForm.getRawValue();
    const normalizedAction = action.trim().toLowerCase();
    const fromTime = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toTime = toDate ? new Date(`${toDate}T23:59:59`).getTime() : null;

    return this.activities.filter((activity) => {
      const matchedAction = !normalizedAction || activity.action.toLowerCase().includes(normalizedAction);
      if (!matchedAction) {
        return false;
      }

      const createdAt = new Date(activity.createdAt).getTime();
      if (fromTime && createdAt < fromTime) {
        return false;
      }

      if (toTime && createdAt > toTime) {
        return false;
      }

      return true;
    });
  }

  onFilterChange(): void {
    const { fromDate, toDate } = this.filterForm.getRawValue();
    if (fromDate && toDate && fromDate > toDate) {
      this.filterError = this.translate.instant('customer.activity.filters.invalidDateRange');
      return;
    }

    this.filterError = '';
  }

  resetFilters(): void {
    this.filterForm.reset({ action: '', fromDate: '', toDate: '' });
    this.filterError = '';
  }

  private loadActivities(): void {
    if (!this.customerId) {
      this.activities = [];
      this.error = '';
      return;
    }

    this.loading = true;
    this.error = '';

    this.customerService.listActivities(this.customerId)
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: (activities) => {
          this.activities = activities;
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('customer.activity.errors.load'));
        }
      });
  }
}
