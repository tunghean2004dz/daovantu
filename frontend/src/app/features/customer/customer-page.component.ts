import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Observable, finalize } from 'rxjs';
import { CustomerResponse, CustomerSummaryResponse } from '../../core/models/app.models';
import { CustomerService } from '../../core/services/customer.service';
import { SessionService } from '../../core/services/session.service';
import { getErrorMessage, toNullableString } from '../../core/utils/api.util';
import { translateEnumValue } from '../../core/utils/enum-label.util';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { CustomerActivityFeedComponent } from './components/customer-activity-feed.component';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

@Component({
  selector: 'app-customer-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent, CustomerActivityFeedComponent, TranslateModule],
  template: `
    <section class="stack-grid">
      <article class="shell-card form-layout">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'customer.meta.kicker' | translate }}</span>
            <h1>{{ 'customer.meta.title' | translate }}</h1>
          </div>
          <div class="inline-actions">
            <select *ngIf="customers.length > 1" [value]="selectedCustomerId" (change)="onCustomerChange($event)">
              <option *ngFor="let customer of customers" [value]="customer.id">
                {{ customer.owner?.fullName || customer.id }}
              </option>
            </select>
            <button class="ghost-button" type="button" (click)="loadCustomers(selectedCustomerId)" [disabled]="loadingCustomers || loadingDetails">
              {{ (loadingCustomers || loadingDetails ? 'common.loading' : 'common.reload') | translate }}
            </button>
          </div>
        </div>

        <p class="subtle" *ngIf="selectedCustomer?.owner as owner">
          {{ 'customer.owner' | translate }}: {{ owner.fullName }} | {{ owner.email }}
        </p>

        <div class="info-list" *ngIf="loadingCustomers || loadingDetails">
          <div class="skeleton-row"></div>
          <div class="skeleton-row"></div>
        </div>

        <form [formGroup]="customerForm" (ngSubmit)="saveCustomer()" class="form-grid two-up">
          <label *ngIf="session.isAdmin">
            {{ 'customer.fields.ownerUserId' | translate }}
            <input type="text" formControlName="userId" [placeholder]="'customer.fields.ownerUserIdPlaceholder' | translate">
          </label>
          <label>
            {{ 'customer.fields.dob' | translate }}
            <input type="date" formControlName="dob">
          </label>
          <label>
            {{ 'customer.fields.gender' | translate }}
            <select formControlName="gender">
              <option value="">{{ 'common.select' | translate }}</option>
              <option *ngFor="let option of genderOptions" [value]="option">{{ genderLabel(option) }}</option>
            </select>
          </label>
          <label class="span-2">
            {{ 'customer.fields.address' | translate }}
            <textarea rows="3" formControlName="address"></textarea>
          </label>
          <button class="primary-button span-2" type="submit" [disabled]="savingCustomer">
            {{ (savingCustomer ? 'common.saving' : (selectedCustomer ? 'customer.actions.updateProfile' : 'customer.actions.createProfile')) | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>

        <div class="empty-state" *ngIf="!loadingCustomers && !selectedCustomer && !customers.length">
          <strong>{{ 'customer.empty.noCustomer' | translate }}</strong>
          <p class="subtle">{{ 'customer.empty.noCustomerHint' | translate }}</p>
        </div>
      </article>

      <article class="shell-card" *ngIf="selectedCustomer">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'customer.contact.kicker' | translate }}</span>
            <h2>{{ 'customer.contact.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="contactForm" (ngSubmit)="saveContact()" class="form-grid three-up">
          <label>
            {{ 'customer.contact.fields.type' | translate }}
            <input type="text" formControlName="type" placeholder="EMAIL">
          </label>
          <label>
            {{ 'customer.contact.fields.value' | translate }}
            <input type="text" formControlName="value" placeholder="traveler@example.com">
          </label>
          <label>
            {{ 'customer.contact.fields.primary' | translate }}
            <select formControlName="isPrimary">
              <option [ngValue]="true">{{ 'common.yes' | translate }}</option>
              <option [ngValue]="false">{{ 'common.no' | translate }}</option>
            </select>
          </label>
          <div class="inline-actions span-3">
            <button class="primary-button" type="submit">
              {{ (editingContactId ? 'customer.contact.actions.update' : 'customer.contact.actions.add') | translate }}
            </button>
            <button class="ghost-button" type="button" *ngIf="editingContactId" (click)="resetContactForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="tag-list" *ngIf="selectedCustomer.contacts.length; else noContacts">
          <span class="tag-pill" *ngFor="let contact of selectedCustomer.contacts">
            {{ contact.type }}: {{ contact.value }}
            <strong *ngIf="contact.isPrimary">{{ 'customer.contact.primary' | translate }}</strong>
            <button class="ghost-button" type="button" (click)="editContact(contact.id)">{{ 'common.edit' | translate }}</button>
            <button class="inline-icon" type="button" (click)="requestDeleteContact(contact.id)">x</button>
          </span>
        </div>
        <ng-template #noContacts>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'customer.contact.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>

      <article class="shell-card" *ngIf="selectedCustomer">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'customer.document.kicker' | translate }}</span>
            <h2>{{ 'customer.document.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="documentForm" (ngSubmit)="saveDocument()" class="form-grid two-up">
          <label>
            {{ 'customer.document.fields.type' | translate }}
            <select formControlName="docType">
              <option *ngFor="let option of docTypeOptions" [value]="option">{{ docTypeLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'customer.document.fields.number' | translate }}
            <input type="text" formControlName="docNo">
          </label>
          <label>
            {{ 'customer.document.fields.issueDate' | translate }}
            <input type="date" formControlName="issueDate">
          </label>
          <label>
            {{ 'customer.document.fields.expiryDate' | translate }}
            <input type="date" formControlName="expiryDate">
          </label>
          <label>
            {{ 'customer.document.fields.issuePlace' | translate }}
            <input type="text" formControlName="issuePlace">
          </label>
          <label>
            {{ 'customer.document.fields.imageUrl' | translate }}
            <input type="text" formControlName="imageUrl">
          </label>
          <div class="inline-actions span-2">
            <button class="primary-button" type="submit">
              {{ (editingDocumentId ? 'customer.document.actions.update' : 'customer.document.actions.add') | translate }}
            </button>
            <button class="ghost-button" type="button" *ngIf="editingDocumentId" (click)="resetDocumentForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="table-wrap" *ngIf="selectedCustomer.documents.length; else noDocuments">
          <table>
            <thead>
              <tr>
                <th>{{ 'customer.document.table.type' | translate }}</th>
                <th>{{ 'customer.document.table.number' | translate }}</th>
                <th>{{ 'customer.document.table.expiry' | translate }}</th>
                <th>{{ 'customer.document.table.status' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let document of selectedCustomer.documents">
                <td>{{ docTypeLabel(document.docType) }}</td>
                <td>{{ document.docNo }}</td>
                <td>{{ document.expiryDate || ('common.notAvailable' | translate) }}</td>
                <td><span class="status-chip" [ngClass]="statusToneClass(document.verifiedStatus)">{{ statusLabel(document.verifiedStatus) }}</span></td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="editDocument(document.id)">{{ 'common.edit' | translate }}</button>
                  <button class="ghost-button" type="button" (click)="verifyDocument(document.id)" *ngIf="session.isAdmin">{{ 'customer.document.actions.verify' | translate }}</button>
                  <button class="ghost-button danger" type="button" (click)="requestDeleteDocument(document.id)">{{ 'common.delete' | translate }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noDocuments>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'customer.document.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>

      <article class="shell-card" *ngIf="selectedCustomer">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'customer.passenger.kicker' | translate }}</span>
            <h2>{{ 'customer.passenger.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="passengerForm" (ngSubmit)="savePassenger()" class="form-grid two-up">
          <label>
            {{ 'customer.passenger.fields.fullName' | translate }}
            <input type="text" formControlName="fullName">
          </label>
          <label>
            {{ 'customer.passenger.fields.dob' | translate }}
            <input type="date" formControlName="dob">
          </label>
          <label>
            {{ 'customer.passenger.fields.gender' | translate }}
            <select formControlName="gender">
              <option value="">{{ 'common.select' | translate }}</option>
              <option *ngFor="let option of genderOptions" [value]="option">{{ genderLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'customer.passenger.fields.note' | translate }}
            <input type="text" formControlName="note">
          </label>
          <div class="inline-actions span-2">
            <button class="primary-button" type="submit">
              {{ (editingPassengerId ? 'customer.passenger.actions.update' : 'customer.passenger.actions.add') | translate }}
            </button>
            <button class="ghost-button" type="button" *ngIf="editingPassengerId" (click)="resetPassengerForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="tag-list" *ngIf="selectedCustomer.passengers.length; else noPassengers">
          <span class="tag-pill" *ngFor="let passenger of selectedCustomer.passengers">
            {{ passenger.fullName }}
            <button class="ghost-button" type="button" (click)="editPassenger(passenger.id)">{{ 'common.edit' | translate }}</button>
            <button class="inline-icon" type="button" (click)="requestDeletePassenger(passenger.id)">x</button>
          </span>
        </div>
        <ng-template #noPassengers>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'customer.passenger.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>

      <app-customer-activity-feed *ngIf="selectedCustomer" [customerId]="selectedCustomer.id"></app-customer-activity-feed>
    </section>

    <app-confirm-dialog
      [open]="!!confirmState"
      [title]="confirmState?.title ?? ''"
      [message]="confirmState?.message ?? ''"
      [confirmLabel]="confirmState?.confirmLabel ?? ('common.confirm' | translate)"
      tone="danger"
      (confirmed)="confirmPendingAction()"
      (cancelled)="closeConfirm()"
    ></app-confirm-dialog>
  `
})
export class CustomerPageComponent implements OnInit {
  customers: CustomerSummaryResponse[] = [];
  selectedCustomer: CustomerResponse | null = null;
  selectedCustomerId = '';
  loadingCustomers = false;
  loadingDetails = false;
  savingCustomer = false;
  message = '';
  error = '';
  confirmState: ConfirmState | null = null;
  editingContactId = '';
  editingDocumentId = '';
  editingPassengerId = '';
  readonly genderOptions = ['MALE', 'FEMALE', 'OTHER'];
  readonly docTypeOptions = ['PASSPORT', 'ID_CARD', 'DRIVER_LICENSE', 'VISA'];

  readonly customerForm = new FormGroup({
    userId: new FormControl('', { nonNullable: true }),
    dob: new FormControl('', { nonNullable: true }),
    gender: new FormControl('', { nonNullable: true }),
    address: new FormControl('', { nonNullable: true })
  });

  readonly contactForm = new FormGroup({
    type: new FormControl('EMAIL', { nonNullable: true }),
    value: new FormControl('', { nonNullable: true }),
    isPrimary: new FormControl(true, { nonNullable: true })
  });

  readonly documentForm = new FormGroup({
    docType: new FormControl('PASSPORT', { nonNullable: true }),
    docNo: new FormControl('', { nonNullable: true }),
    issueDate: new FormControl('', { nonNullable: true }),
    issuePlace: new FormControl('', { nonNullable: true }),
    expiryDate: new FormControl('', { nonNullable: true }),
    imageUrl: new FormControl('', { nonNullable: true })
  });

  readonly passengerForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true }),
    dob: new FormControl('', { nonNullable: true }),
    gender: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true })
  });

  constructor(
    public readonly session: SessionService,
    private readonly customerService: CustomerService,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(preferredCustomerId?: string): void {
    this.loadingCustomers = true;
    this.error = '';

    this.customerService.listCustomers()
      .pipe(finalize(() => {
        this.loadingCustomers = false;
      }))
      .subscribe({
        next: (customers) => {
          this.customers = customers;
          if (!customers.length) {
            this.selectedCustomer = null;
            this.selectedCustomerId = '';
            this.customerForm.reset({ userId: '', dob: '', gender: '', address: '' });
            return;
          }

          const nextCustomerId = preferredCustomerId || this.selectedCustomerId || customers[0].id;
          this.selectCustomer(nextCustomerId);
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('customer.feedback.listError'));
        }
      });
  }

  onCustomerChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    if (target?.value) {
      this.selectCustomer(target.value);
    }
  }

  selectCustomer(customerId: string): void {
    if (!customerId) {
      return;
    }

    this.selectedCustomerId = customerId;
    this.loadingDetails = true;
    this.error = '';

    this.customerService.getCustomer(customerId)
      .pipe(finalize(() => {
        this.loadingDetails = false;
      }))
      .subscribe({
        next: (customer) => {
          this.selectedCustomer = customer;
          this.customerForm.patchValue({
            userId: customer.owner?.userId ?? '',
            dob: customer.dob ?? '',
            gender: customer.gender ?? '',
            address: customer.address ?? ''
          });
          this.resetContactForm();
          this.resetDocumentForm();
          this.resetPassengerForm();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('customer.feedback.detailError'));
        }
      });
  }

  saveCustomer(): void {
    this.savingCustomer = true;
    this.message = '';
    this.error = '';

    const payload = {
      userId: toNullableString(this.customerForm.value.userId),
      dob: toNullableString(this.customerForm.value.dob),
      gender: toNullableString(this.customerForm.value.gender),
      address: toNullableString(this.customerForm.value.address)
    };

    const request = this.selectedCustomer
      ? this.customerService.updateCustomer(this.selectedCustomer.id, payload)
      : this.customerService.createCustomer(payload);

    request
      .pipe(finalize(() => {
        this.savingCustomer = false;
      }))
      .subscribe({
        next: (customer) => {
          this.message = this.t('customer.feedback.profileSaved');
          this.selectedCustomer = customer;
          this.selectedCustomerId = customer.id;
          this.loadCustomers(customer.id);
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('customer.feedback.profileSaveError'));
        }
      });
  }

  saveContact(): void {
    if (!this.selectedCustomer) {
      return;
    }

    const payload = this.contactForm.getRawValue();
    const request = this.editingContactId
      ? this.customerService.updateContact(this.selectedCustomer.id, this.editingContactId, payload)
      : this.customerService.createContact(this.selectedCustomer.id, payload);

    this.runMutation(
      request,
      this.editingContactId ? this.t('customer.feedback.contactUpdated') : this.t('customer.feedback.contactAdded'),
      () => {
        this.resetContactForm();
        this.refreshCustomer();
      }
    );
  }

  editContact(contactId: string): void {
    const contact = this.selectedCustomer?.contacts.find((item) => item.id === contactId);
    if (!contact) {
      return;
    }

    this.editingContactId = contact.id;
    this.contactForm.patchValue({
      type: contact.type,
      value: contact.value,
      isPrimary: contact.isPrimary
    });
  }

  resetContactForm(): void {
    this.editingContactId = '';
    this.contactForm.reset({ type: 'EMAIL', value: '', isPrimary: true });
  }

  requestDeleteContact(contactId: string): void {
    if (!this.selectedCustomer) {
      return;
    }

    this.confirmState = {
      title: this.t('customer.contact.confirmDeleteTitle'),
      message: this.t('customer.contact.confirmDeleteMessage'),
      confirmLabel: this.t('customer.contact.confirmDeleteAction'),
      action: () => this.runMutation(
        this.customerService.deleteContact(this.selectedCustomer!.id, contactId),
        this.t('customer.feedback.contactDeleted'),
        () => {
          if (this.editingContactId === contactId) {
            this.resetContactForm();
          }
          this.refreshCustomer();
        }
      )
    };
  }

  saveDocument(): void {
    if (!this.selectedCustomer) {
      return;
    }

    const payload = {
      docType: this.documentForm.value.docType ?? 'PASSPORT',
      docNo: this.documentForm.value.docNo ?? '',
      issueDate: toNullableString(this.documentForm.value.issueDate),
      issuePlace: toNullableString(this.documentForm.value.issuePlace),
      expiryDate: toNullableString(this.documentForm.value.expiryDate),
      imageUrl: toNullableString(this.documentForm.value.imageUrl)
    };
    const request = this.editingDocumentId
      ? this.customerService.updateDocument(this.selectedCustomer.id, this.editingDocumentId, payload)
      : this.customerService.createDocument(this.selectedCustomer.id, payload);

    this.runMutation(
      request,
      this.editingDocumentId ? this.t('customer.feedback.documentUpdated') : this.t('customer.feedback.documentAdded'),
      () => {
        this.resetDocumentForm();
        this.refreshCustomer();
      }
    );
  }

  editDocument(documentId: string): void {
    const document = this.selectedCustomer?.documents.find((item) => item.id === documentId);
    if (!document) {
      return;
    }

    this.editingDocumentId = document.id;
    this.documentForm.patchValue({
      docType: document.docType,
      docNo: document.docNo,
      issueDate: document.issueDate ?? '',
      issuePlace: document.issuePlace ?? '',
      expiryDate: document.expiryDate ?? '',
      imageUrl: document.imageUrl ?? ''
    });
  }

  resetDocumentForm(): void {
    this.editingDocumentId = '';
    this.documentForm.reset({
      docType: 'PASSPORT',
      docNo: '',
      issueDate: '',
      issuePlace: '',
      expiryDate: '',
      imageUrl: ''
    });
  }

  verifyDocument(documentId: string): void {
    if (!this.selectedCustomer) {
      return;
    }

    this.runMutation(
      this.customerService.verifyDocument(this.selectedCustomer.id, documentId),
      this.t('customer.feedback.documentVerified'),
      () => this.refreshCustomer()
    );
  }

  requestDeleteDocument(documentId: string): void {
    if (!this.selectedCustomer) {
      return;
    }

    this.confirmState = {
      title: this.t('customer.document.confirmDeleteTitle'),
      message: this.t('customer.document.confirmDeleteMessage'),
      confirmLabel: this.t('customer.document.confirmDeleteAction'),
      action: () => this.runMutation(
        this.customerService.deleteDocument(this.selectedCustomer!.id, documentId),
        this.t('customer.feedback.documentDeleted'),
        () => {
          if (this.editingDocumentId === documentId) {
            this.resetDocumentForm();
          }
          this.refreshCustomer();
        }
      )
    };
  }

  savePassenger(): void {
    if (!this.selectedCustomer) {
      return;
    }

    const payload = {
      fullName: this.passengerForm.value.fullName ?? '',
      dob: toNullableString(this.passengerForm.value.dob),
      gender: toNullableString(this.passengerForm.value.gender),
      note: toNullableString(this.passengerForm.value.note)
    };
    const request = this.editingPassengerId
      ? this.customerService.updatePassenger(this.selectedCustomer.id, this.editingPassengerId, payload)
      : this.customerService.createPassenger(this.selectedCustomer.id, payload);

    this.runMutation(
      request,
      this.editingPassengerId ? this.t('customer.feedback.passengerUpdated') : this.t('customer.feedback.passengerAdded'),
      () => {
        this.resetPassengerForm();
        this.refreshCustomer();
      }
    );
  }

  editPassenger(passengerId: string): void {
    const passenger = this.selectedCustomer?.passengers.find((item) => item.id === passengerId);
    if (!passenger) {
      return;
    }

    this.editingPassengerId = passenger.id;
    this.passengerForm.patchValue({
      fullName: passenger.fullName,
      dob: passenger.dob ?? '',
      gender: passenger.gender ?? '',
      note: passenger.note ?? ''
    });
  }

  resetPassengerForm(): void {
    this.editingPassengerId = '';
    this.passengerForm.reset({ fullName: '', dob: '', gender: '', note: '' });
  }

  requestDeletePassenger(passengerId: string): void {
    if (!this.selectedCustomer) {
      return;
    }

    this.confirmState = {
      title: this.t('customer.passenger.confirmDeleteTitle'),
      message: this.t('customer.passenger.confirmDeleteMessage'),
      confirmLabel: this.t('customer.passenger.confirmDeleteAction'),
      action: () => this.runMutation(
        this.customerService.deletePassenger(this.selectedCustomer!.id, passengerId),
        this.t('customer.feedback.passengerDeleted'),
        () => {
          if (this.editingPassengerId === passengerId) {
            this.resetPassengerForm();
          }
          this.refreshCustomer();
        }
      )
    };
  }

  closeConfirm(): void {
    this.confirmState = null;
  }

  confirmPendingAction(): void {
    const action = this.confirmState?.action;
    this.confirmState = null;
    action?.();
  }

  genderLabel(gender: string): string {
    return translateEnumValue(this.translate, 'gender', gender);
  }

  docTypeLabel(docType: string): string {
    return translateEnumValue(this.translate, 'docType', docType);
  }

  statusLabel(status: string): string {
    return translateEnumValue(this.translate, 'status', status);
  }

  statusToneClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'VERIFIED' || normalized === 'ACTIVE') {
      return 'success';
    }

    if (normalized === 'REJECTED' || normalized === 'CANCELLED') {
      return 'danger';
    }

    if (normalized === 'PENDING' || normalized === 'SCHEDULED') {
      return 'warning';
    }

    return 'neutral';
  }

  private refreshCustomer(): void {
    if (this.selectedCustomerId) {
      this.selectCustomer(this.selectedCustomerId);
    }
  }

  private runMutation<T>(request: Observable<T>, successMessage: string, onSuccess: () => void): void {
    this.message = '';
    this.error = '';

    request.subscribe({
      next: () => {
        this.message = successMessage;
        onSuccess();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('customer.feedback.updateError'));
      }
    });
  }

  private t(key: string): string {
    return this.translate.instant(key);
  }
}
