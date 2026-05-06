import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription, finalize } from 'rxjs';
import { AdminUserResponse, BookedTripResponse, RoleResponse } from '../../core/models/app.models';
import { AuthService } from '../../core/services/auth.service';
import { BookingService } from '../../core/services/booking.service';
import { NotificationService } from '../../core/services/notification.service';
import { SessionService } from '../../core/services/session.service';
import { UserService } from '../../core/services/user.service';
import { getErrorMessage } from '../../core/utils/api.util';
import { translateEnumValue } from '../../core/utils/enum-label.util';

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslateModule, RouterLink],
  template: `
    <section class="stack-grid">
      <article class="shell-card form-layout" *ngIf="session.isAdmin">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Admin Accounts</span>
            <h2>Danh sách tài khoản (phân trang)</h2>
            <p class="subtle">Quản lý tài khoản người dùng, vai trò và trạng thái ngay tại trang account.</p>
          </div>
          <button class="ghost-button" type="button" (click)="reloadAdminUsers()" [disabled]="loadingAdminUsers">
            {{ loadingAdminUsers ? 'Đang tải...' : 'Tải lại danh sách' }}
          </button>
        </div>

        <div class="inline-actions">
          <input
            type="text"
            [value]="adminUsersKeyword"
            (input)="onAdminKeywordInput($event)"
            placeholder="Tìm theo tên hoặc email"
          >
          <button class="ghost-button" type="button" (click)="searchAdminUsers()" [disabled]="loadingAdminUsers">
            Tìm kiếm
          </button>
        </div>

        <p class="feedback success" *ngIf="adminUsersMessage">{{ adminUsersMessage }}</p>
        <p class="feedback error" *ngIf="adminUsersError">{{ adminUsersError }}</p>

        <div class="table-wrap" *ngIf="adminUsers.length; else noAdminUsers">
          <table>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Trạng thái</th>
                <th>Vai trò</th>
                <th>Tạo lúc</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let adminUser of adminUsers">
                <td>
                  <strong>{{ adminUser.fullName }}</strong>
                  <div class="subtle" *ngIf="adminUser.phone">{{ adminUser.phone }}</div>
                </td>
                <td>{{ adminUser.email }}</td>
                <td><span class="status-chip" [ngClass]="statusToneClass(adminUser.status)">{{ statusLabel(adminUser.status) }}</span></td>
                <td>
                  <div class="tag-list">
                    <span class="tag-chip" *ngFor="let roleCode of adminUser.roles">{{ roleLabel(roleCode) }}</span>
                  </div>
                </td>
                <td>{{ adminUser.createdAt | date:'medium' }}</td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="openAdminUserEditor(adminUser)">Sửa</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noAdminUsers>
          <div class="empty-state compact-empty-state">
            <strong>Không có tài khoản nào phù hợp.</strong>
          </div>
        </ng-template>

        <div class="inline-actions" *ngIf="adminUsersTotalElements > 0">
          <button class="ghost-button" type="button" (click)="goToAdminUsersPage(adminUsersPage - 1)" [disabled]="adminUsersPage <= 0 || loadingAdminUsers">
            Trang trước
          </button>
          <span class="subtle">
            Hiển thị {{ adminUsersFrom }}-{{ adminUsersTo }} / {{ adminUsersTotalElements }} (trang {{ adminUsersPage + 1 }}/{{ adminUsersTotalPages || 1 }})
          </span>
          <button class="ghost-button" type="button" (click)="goToAdminUsersPage(adminUsersPage + 1)" [disabled]="adminUsersPage + 1 >= adminUsersTotalPages || loadingAdminUsers">
            Trang sau
          </button>
        </div>

        <article class="empty-state" *ngIf="editingAdminUser">
          <div class="section-heading">
            <div>
              <span class="eyebrow">Edit User</span>
              <h3>Cập nhật tài khoản: {{ editingAdminUser.email }}</h3>
            </div>
          </div>

          <form [formGroup]="adminUserForm" (ngSubmit)="saveAdminUser()" class="form-grid two-up">
            <label>
              Họ tên
              <input type="text" formControlName="fullName">
            </label>
            <label>
              Email
              <input type="email" formControlName="email" [readonly]="true">
            </label>
            <label>
              Số điện thoại
              <input type="text" formControlName="phone">
            </label>
            <label>
              Trạng thái
              <select formControlName="status">
                <option *ngFor="let option of adminUserStatusOptions" [value]="option">{{ statusLabel(option) }}</option>
              </select>
            </label>
            <label class="span-2">
              Vai trò
              <select formControlName="roleCodes" multiple size="6">
                <option *ngFor="let role of adminRoles" [value]="role.code">{{ roleLabel(role.code) }}</option>
              </select>
            </label>

            <div class="inline-actions span-2">
              <button class="primary-button" type="submit" [disabled]="adminUserForm.invalid || savingAdminUser">
                {{ savingAdminUser ? 'Đang lưu...' : 'Lưu thay đổi' }}
              </button>
              <button class="ghost-button" type="button" (click)="cancelAdminUserEditor()">Huỷ</button>
            </div>
          </form>
        </article>
      </article>

      <article class="shell-card form-layout">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'account.meta.kicker' | translate }}</span>
            <h1>{{ 'account.meta.title' | translate }}</h1>
          </div>
          <button class="ghost-button" type="button" (click)="loadProfile()" [disabled]="loadingProfile">
            {{ (loadingProfile ? 'common.loading' : 'common.reload') | translate }}
          </button>
        </div>

        <p class="subtle" *ngIf="session.user as user">
          {{ 'account.summary.loggedInAs' | translate }} {{ user.email }} | {{ user.roles.map(roleLabel).join(', ') }}
        </p>

        <div class="info-list" *ngIf="loadingProfile">
          <div class="skeleton-row"></div>
        </div>

        <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="form-grid two-up">
          <label>
            {{ 'account.profile.fields.fullName' | translate }}
            <input type="text" formControlName="fullName">
            <span class="field-error" *ngIf="profileForm.controls.fullName.invalid && profileForm.controls.fullName.touched">{{ 'account.profile.errors.fullNameRequired' | translate }}</span>
          </label>

          <label>
            {{ 'account.profile.fields.phone' | translate }}
            <input type="text" formControlName="phone">
          </label>

          <label>
            {{ 'account.profile.fields.email' | translate }}
            <input type="email" [value]="session.user?.email || ''" disabled>
          </label>

          <label>
            {{ 'account.profile.fields.status' | translate }}
            <input type="text" [value]="statusLabel(session.user?.status)" disabled>
          </label>

          <button class="primary-button span-2" type="submit" [disabled]="profileForm.invalid || savingProfile">
            {{ (savingProfile ? 'common.saving' : 'account.profile.actions.save') | translate }}
          </button>
        </form>
      </article>

      <article id="bookings-section" class="shell-card form-layout">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Đặt Tour</span>
            <h2>Tour đã đặt</h2>
            <p class="subtle">Danh sách tour bạn đã đặt từ trang Chuyến đi.</p>
          </div>
          <a class="secondary-link" routerLink="/trips">Đặt tour mới</a>
        </div>

        <div class="table-wrap" *ngIf="bookedTrips.length; else noBookedTrips">
          <table>
            <thead>
              <tr>
                <th>Tuyến</th>
                <th>Nhà cung cấp</th>
                <th>Khởi hành</th>
                <th>Giá</th>
                <th>Trạng thái</th>
                <th>Đặt lúc</th>
                <th></th>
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
                  <button class="ghost-button danger" type="button" (click)="cancelBookedTrip(bookedTrip)">Huỷ đặt</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noBookedTrips>
          <div class="empty-state compact-empty-state">
            <strong>Bạn chưa đặt tour nào.</strong>
            <p class="subtle">Vào trang Chuyến đi và bấm “Đặt tour” để bắt đầu.</p>
          </div>
        </ng-template>
      </article>

      <article class="shell-card form-layout">
        <div>
          <span class="eyebrow">{{ 'account.security.kicker' | translate }}</span>
          <h2>{{ 'account.security.title' | translate }}</h2>
        </div>

        <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="form-grid">
          <label>
            {{ 'account.security.fields.currentPassword' | translate }}
            <input type="password" formControlName="currentPassword">
          </label>

          <label>
            {{ 'account.security.fields.newPassword' | translate }}
            <input type="password" formControlName="newPassword">
            <span class="field-error" *ngIf="passwordForm.controls.newPassword.invalid && passwordForm.controls.newPassword.touched">{{ 'account.security.errors.newPasswordMin' | translate }}</span>
          </label>

          <button class="primary-button" type="submit" [disabled]="passwordForm.invalid || changingPassword">
            {{ (changingPassword ? 'account.security.actions.updating' : 'account.security.actions.changePassword') | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>
      </article>

      <article class="shell-card form-layout">
        <div>
          <span class="eyebrow">{{ 'account.callAdmin.kicker' | translate }}</span>
          <h2>{{ 'account.callAdmin.title' | translate }}</h2>
          <p class="subtle">{{ 'account.callAdmin.subtitle' | translate }}</p>
          <a class="secondary-link" routerLink="/support">{{ 'support.meta.title' | translate }}</a>
        </div>

        <form [formGroup]="callAdminForm" (ngSubmit)="callAdmin()" class="form-grid">
          <label>
            {{ 'account.callAdmin.fields.subject' | translate }}
            <input type="text" formControlName="subject">
            <span class="field-error" *ngIf="callAdminForm.controls.subject.invalid && callAdminForm.controls.subject.touched">
              {{ 'account.callAdmin.errors.subjectMin' | translate }}
            </span>
          </label>

          <label>
            {{ 'account.callAdmin.fields.message' | translate }}
            <textarea formControlName="message"></textarea>
            <span class="field-error" *ngIf="callAdminForm.controls.message.invalid && callAdminForm.controls.message.touched">
              {{ 'account.callAdmin.errors.messageMin' | translate }}
            </span>
          </label>

          <button class="primary-button" type="submit" [disabled]="callAdminForm.invalid || sendingAdminCall">
            {{ (sendingAdminCall ? 'account.callAdmin.actions.sending' : 'account.callAdmin.actions.send') | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="callAdminMessage">{{ callAdminMessage }}</p>
        <p class="feedback error" *ngIf="callAdminError">{{ callAdminError }}</p>
      </article>
    </section>
  `
})
export class AccountPageComponent implements OnInit, OnDestroy {
  loadingProfile = false;
  savingProfile = false;
  changingPassword = false;
  sendingAdminCall = false;
  loadingAdminUsers = false;
  savingAdminUser = false;
  message = '';
  error = '';
  callAdminMessage = '';
  callAdminError = '';
  adminUsersMessage = '';
  adminUsersError = '';

  adminUsers: AdminUserResponse[] = [];
  bookedTrips: BookedTripResponse[] = [];
  adminRoles: RoleResponse[] = [];
  editingAdminUser: AdminUserResponse | null = null;
  adminUsersKeyword = '';
  adminUsersPage = 0;
  adminUsersSize = 10;
  adminUsersTotalElements = 0;
  adminUsersTotalPages = 0;
  readonly adminUserStatusOptions = ['PENDING', 'ACTIVE', 'SUSPENDED'];

  private bookingSubscription?: Subscription;

  readonly profileForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true })
  });

  readonly passwordForm = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  readonly callAdminForm = new FormGroup({
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10)] })
  });

  readonly adminUserForm = new FormGroup({
    id: new FormControl('', { nonNullable: true }),
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    status: new FormControl('ACTIVE', { nonNullable: true, validators: [Validators.required] }),
    roleCodes: new FormControl<string[]>([], { nonNullable: true, validators: [Validators.required] })
  });

  constructor(
    public readonly session: SessionService,
    private readonly route: ActivatedRoute,
    private readonly userService: UserService,
    private readonly bookingService: BookingService,
    private readonly authService: AuthService,
    private readonly notificationService: NotificationService,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.hydrateBookedTrips();
    this.bookingSubscription = this.bookingService.bookedTrips$.subscribe(() => {
      this.hydrateBookedTrips();
    });
    const section = this.route.snapshot.queryParamMap.get('section');
    if (section === 'bookings') {
      window.setTimeout(() => {
        document.getElementById('bookings-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    if (this.session.isAdmin) {
      this.loadAdminRoles();
      this.loadAdminUsers(0);
    }
  }

  ngOnDestroy(): void {
    this.bookingSubscription?.unsubscribe();
  }

  loadProfile(): void {
    this.loadingProfile = true;
    this.error = '';

    this.userService.me()
      .pipe(finalize(() => {
        this.loadingProfile = false;
      }))
      .subscribe({
        next: (user) => {
          this.session.updateUser(user);
          this.profileForm.patchValue({
            fullName: user.fullName,
            phone: user.phone ?? ''
          });
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('account.feedback.loadError'));
        }
      });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      return;
    }

    this.savingProfile = true;
    this.message = '';
    this.error = '';

    this.userService.updateMe(this.profileForm.getRawValue())
      .pipe(finalize(() => {
        this.savingProfile = false;
      }))
      .subscribe({
        next: (user) => {
          this.session.updateUser(user);
          this.message = this.translate.instant('account.feedback.profileUpdated');
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('account.feedback.profileUpdateError'));
        }
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      return;
    }

    this.changingPassword = true;
    this.message = '';
    this.error = '';

    this.authService.changePassword(this.passwordForm.getRawValue())
      .pipe(finalize(() => {
        this.changingPassword = false;
      }))
      .subscribe({
        next: () => {
          this.message = this.translate.instant('account.feedback.passwordChanged');
          this.passwordForm.reset({ currentPassword: '', newPassword: '' });
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('account.feedback.passwordChangeError'));
        }
      });
  }

  callAdmin(): void {
    if (this.callAdminForm.invalid) {
      this.callAdminForm.markAllAsTouched();
      return;
    }

    this.sendingAdminCall = true;
    this.callAdminMessage = '';
    this.callAdminError = '';

    this.notificationService.callAdmin(this.callAdminForm.getRawValue())
      .pipe(finalize(() => {
        this.sendingAdminCall = false;
      }))
      .subscribe({
        next: (response) => {
          this.callAdminMessage = this.translate.instant('account.feedback.callAdminSent', { count: response.notifiedAdminCount });
          this.callAdminForm.reset({ subject: '', message: '' });
        },
        error: (error: unknown) => {
          this.callAdminError = getErrorMessage(error, this.translate.instant('account.feedback.callAdminError'));
        }
      });
  }

  cancelBookedTrip(bookedTrip: BookedTripResponse): void {
    const removed = this.bookingService.cancelBookedTrip(bookedTrip.tripId);
    if (removed) {
      this.hydrateBookedTrips();
      this.message = 'Đã huỷ tour đã đặt.';
      return;
    }
    this.error = 'Không tìm thấy tour đã đặt để huỷ.';
  }

  onAdminKeywordInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.adminUsersKeyword = input?.value ?? '';
  }

  searchAdminUsers(): void {
    this.loadAdminUsers(0);
  }

  reloadAdminUsers(): void {
    this.loadAdminUsers(this.adminUsersPage);
  }

  goToAdminUsersPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.adminUsersTotalPages) {
      return;
    }
    this.loadAdminUsers(nextPage);
  }

  openAdminUserEditor(user: AdminUserResponse): void {
    this.editingAdminUser = user;
    this.adminUsersMessage = '';
    this.adminUsersError = '';
    this.adminUserForm.patchValue({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? '',
      status: user.status,
      roleCodes: [...user.roles]
    });
  }

  cancelAdminUserEditor(): void {
    this.editingAdminUser = null;
    this.savingAdminUser = false;
    this.adminUserForm.reset({
      id: '',
      fullName: '',
      email: '',
      phone: '',
      status: 'ACTIVE',
      roleCodes: []
    });
  }

  saveAdminUser(): void {
    if (this.adminUserForm.invalid) {
      this.adminUserForm.markAllAsTouched();
      return;
    }

    const payload = this.adminUserForm.getRawValue();
    if (!payload.id) {
      return;
    }

    this.savingAdminUser = true;
    this.adminUsersMessage = '';
    this.adminUsersError = '';
    this.message = '';

    this.userService.updateUserByAdmin(payload.id, {
      fullName: payload.fullName,
      phone: payload.phone,
      status: payload.status,
      roleCodes: payload.roleCodes
    })
      .pipe(finalize(() => {
        this.savingAdminUser = false;
      }))
      .subscribe({
        next: (updatedUser) => {
          this.adminUsersMessage = 'Cập nhật tài khoản thành công.';
          this.cancelAdminUserEditor();
          this.loadAdminUsers(this.adminUsersPage);
          if (updatedUser.id === this.session.user?.id) {
            this.loadProfile();
          }
        },
        error: (error: unknown) => {
          this.adminUsersMessage = '';
          this.adminUsersError = getErrorMessage(error, 'Không thể cập nhật tài khoản.');
        }
      });
  }

  get adminUsersFrom(): number {
    if (this.adminUsersTotalElements === 0) {
      return 0;
    }
    return this.adminUsersPage * this.adminUsersSize + 1;
  }

  get adminUsersTo(): number {
    return Math.min((this.adminUsersPage + 1) * this.adminUsersSize, this.adminUsersTotalElements);
  }

  statusLabel(status: string | null | undefined): string {
    return translateEnumValue(this.translate, 'status', status ?? '');
  }

  roleLabel(roleCode: string): string {
    return translateEnumValue(this.translate, 'role', roleCode);
  }

  statusToneClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'ACTIVE') {
      return 'success';
    }
    if (normalized === 'SUSPENDED') {
      return 'danger';
    }
    return 'warning';
  }

  private loadAdminUsers(page: number): void {
    this.loadingAdminUsers = true;
    this.adminUsersMessage = '';
    this.adminUsersError = '';

    this.userService.listUsersPaged({
      page,
      size: this.adminUsersSize,
      keyword: this.adminUsersKeyword
    })
      .pipe(finalize(() => {
        this.loadingAdminUsers = false;
      }))
      .subscribe({
        next: (usersPage) => {
          this.adminUsers = usersPage.content;
          this.adminUsersPage = usersPage.page;
          this.adminUsersSize = usersPage.size;
          this.adminUsersTotalElements = usersPage.totalElements;
          this.adminUsersTotalPages = usersPage.totalPages;
          if (this.editingAdminUser && !usersPage.content.some((user) => user.id === this.editingAdminUser?.id)) {
            this.cancelAdminUserEditor();
          }
        },
        error: (error: unknown) => {
          this.adminUsersError = getErrorMessage(error, 'Không thể tải danh sách tài khoản.');
        }
      });
  }

  private loadAdminRoles(): void {
    this.userService.listRoles().subscribe({
      next: (roles) => {
        this.adminRoles = roles;
      },
      error: (error: unknown) => {
        this.adminUsersError = getErrorMessage(error, 'Không thể tải danh sách role.');
      }
    });
  }

  private hydrateBookedTrips(): void {
    this.bookedTrips = this.bookingService.listBookedTrips();
  }
}
