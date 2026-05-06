import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription, forkJoin } from 'rxjs';
import { AdminCallResponse, LocationResponse, NotificationRealtimeEvent, ProviderResponse, RoleResponse, TripImageResponse, TripResponse, UserSummaryResponse } from '../../core/models/app.models';
import { LocationService } from '../../core/services/location.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProviderService } from '../../core/services/provider.service';
import { SessionService } from '../../core/services/session.service';
import { TripService } from '../../core/services/trip.service';
import { UserService } from '../../core/services/user.service';
import { VoiceCallInvite, VoiceCallService, VoiceCallState } from '../../core/services/voice-call.service';
import { getErrorMessage, toArrayValue, toDateTimeLocalValue, toIsoDateTimeValue, toNullableString } from '../../core/utils/api.util';
import { translateEnumValue, translatePermissionGroup } from '../../core/utils/enum-label.util';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

type AdminSection = 'access' | 'calls' | 'providers' | 'locations' | 'trips';

interface AdminMenuItem {
  key: AdminSection;
  label: string;
  description: string;
}

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ConfirmDialogComponent, TranslateModule],
  template: `
    <section class="stack-grid">
      <article class="shell-card admin-submenu">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Admin Navigation</span>
            <h2>Khu vực quản trị</h2>
          </div>
        </div>

        <div class="inline-actions">
          <button
            class="nav-pill"
            type="button"
            *ngFor="let item of adminMenuItems"
            [class.active]="activeAdminSection === item.key"
            (click)="activeAdminSection = item.key"
          >
            <strong>{{ item.label }}</strong>
            <span>{{ item.description }}</span>
          </button>
        </div>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>
      </article>

      <article class="shell-card" *ngIf="activeAdminSection === 'access'">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'admin.meta.kicker' | translate }}</span>
            <h1>{{ 'admin.meta.title' | translate }}</h1>
          </div>
          <button class="ghost-button" type="button" (click)="reloadAll()" [disabled]="loading">
            {{ (loading ? 'admin.actions.syncing' : 'admin.actions.reload') | translate }}
          </button>
        </div>

        <div class="info-list" *ngIf="loading">
          <div class="skeleton-row"></div>
          <div class="skeleton-row"></div>
          <div class="skeleton-row"></div>
        </div>

        <div class="stack-grid compact-grid">
          <form [formGroup]="roleForm" (ngSubmit)="saveRole()" class="form-grid two-up">
            <label>
              {{ 'admin.role.fields.code' | translate }}
              <input type="text" formControlName="code" placeholder="ROLE_SUPPORT">
            </label>
            <label>
              {{ 'admin.role.fields.name' | translate }}
              <input type="text" formControlName="name">
            </label>
            <label class="span-2">
              {{ 'admin.role.fields.description' | translate }}
              <input type="text" formControlName="description">
            </label>
            <label class="span-2">
              {{ 'admin.role.fields.permissionCodes' | translate }}
              <select formControlName="permissionCodes" multiple size="6">
                <option *ngFor="let permission of permissionOptions" [value]="permission">{{ permissionLabel(permission) }}</option>
              </select>
            </label>
            <div class="inline-actions span-2">
              <button class="primary-button" type="submit">{{ (editingRoleId ? 'admin.role.actions.update' : 'admin.role.actions.create') | translate }}</button>
              <button class="ghost-button" type="button" *ngIf="editingRoleId" (click)="resetRoleForm()">{{ 'common.cancel' | translate }}</button>
            </div>
          </form>

          <form [formGroup]="assignmentForm" (ngSubmit)="assignRoles()" class="form-grid two-up">
            <label>
              {{ 'admin.assignment.fields.user' | translate }}
              <select formControlName="userId">
                <option value="">{{ 'admin.assignment.placeholder.selectUser' | translate }}</option>
                <option *ngFor="let user of users" [value]="user.id">{{ user.fullName }} ({{ user.email }})</option>
              </select>
            </label>
            <label>
              {{ 'admin.assignment.fields.roles' | translate }}
              <select formControlName="roleCodes" multiple size="6">
                <option *ngFor="let role of roles" [value]="role.code">{{ roleLabel(role.code) }}</option>
              </select>
            </label>
            <button class="primary-button span-2" type="submit">{{ 'admin.assignment.actions.assign' | translate }}</button>
          </form>
        </div>

        <div class="table-wrap" *ngIf="roles.length">
          <table>
            <thead>
              <tr>
                <th>{{ 'admin.role.table.role' | translate }}</th>
                <th>{{ 'admin.role.table.permissions' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let role of roles">
                <td>
                  <strong>{{ roleLabel(role.code) }}</strong>
                  <div class="subtle">{{ role.name }}</div>
                  <div class="subtle">{{ role.code }}</div>
                </td>
                <td>
                  <div class="permission-groups" *ngIf="role.permissions.length; else noRolePermissions">
                    <div class="permission-group" *ngFor="let group of permissionGroups(role)">
                      <span class="permission-group__label">{{ group.groupLabel }}</span>
                      <span class="tag-chip" *ngFor="let permissionCode of group.codes">{{ permissionLabel(permissionCode) }}</span>
                    </div>
                  </div>
                  <ng-template #noRolePermissions>
                    <span class="subtle">{{ 'admin.role.table.noPermissions' | translate }}</span>
                  </ng-template>
                </td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="editRole(role)">{{ 'common.edit' | translate }}</button>
                  <button class="ghost-button danger" type="button" (click)="requestDeleteRole(role.id)">{{ 'common.delete' | translate }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <article class="shell-card" *ngIf="activeAdminSection === 'calls'">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'admin.adminCall.kicker' | translate }}</span>
            <h2>{{ 'admin.adminCall.title' | translate }}</h2>
          </div>
          <div class="inline-actions">
            <span class="status-chip" [class.live]="adminCallRealtimeConnected">
              {{ (adminCallRealtimeConnected ? 'admin.adminCall.realtime.connected' : 'admin.adminCall.realtime.connecting') | translate }}
            </span>
            <button class="ghost-button" type="button" (click)="reloadAdminCalls()">
              {{ 'admin.adminCall.actions.reload' | translate }}
            </button>
          </div>
        </div>

        <p class="feedback error" *ngIf="adminCallError">{{ adminCallError }}</p>
        <p class="feedback error" *ngIf="voiceCallState.error">{{ voiceCallState.error }}</p>

        <article class="empty-state" *ngIf="incomingVoiceInvite as invite">
          <div class="section-heading">
            <div>
              <span class="eyebrow">{{ 'admin.voice.incoming.kicker' | translate }}</span>
              <h3>{{ 'admin.voice.incoming.title' | translate }}</h3>
              <p class="subtle">
                {{ invite.fromName || ('common.notAvailable' | translate) }}
              </p>
            </div>
            <span class="status-chip warning">{{ 'voice.phase.incoming' | translate }}</span>
          </div>

          <div class="inline-actions">
            <button class="primary-button" type="button" (click)="acceptIncomingVoiceCall()">
              {{ 'admin.voice.actions.accept' | translate }}
            </button>
            <button class="ghost-button danger" type="button" (click)="rejectIncomingVoiceCall()">
              {{ 'admin.voice.actions.reject' | translate }}
            </button>
          </div>
        </article>

        <article class="empty-state" *ngIf="voiceCallState.phase !== 'idle' && voiceCallState.phase !== 'incoming'">
          <div class="section-heading">
            <div>
              <span class="eyebrow">{{ 'admin.voice.active.kicker' | translate }}</span>
              <h3>{{ voicePhaseLabel(voiceCallState.phase) }}</h3>
              <p class="subtle" *ngIf="voiceCallState.remoteUserName">
                {{ voiceCallState.remoteUserName }}
              </p>
            </div>
            <span class="status-chip" [ngClass]="voiceStatusToneClass(voiceCallState.phase)">
              {{ voicePhaseLabel(voiceCallState.phase) }}
            </span>
          </div>

          <div class="inline-actions">
            <button class="ghost-button" type="button" (click)="toggleVoiceMute()">
              {{ (voiceCallState.localMuted ? 'voice.actions.unmute' : 'voice.actions.mute') | translate }}
            </button>
            <button class="ghost-button danger" type="button" (click)="hangupVoiceCall()">
              {{ 'voice.actions.hangup' | translate }}
            </button>
          </div>
        </article>

        <div class="table-wrap" *ngIf="adminCalls.length; else noAdminCalls">
          <table>
            <thead>
              <tr>
                <th>{{ 'admin.adminCall.table.time' | translate }}</th>
                <th>{{ 'admin.adminCall.table.caller' | translate }}</th>
                <th>{{ 'admin.adminCall.table.subject' | translate }}</th>
                <th>{{ 'admin.adminCall.table.message' | translate }}</th>
                <th>{{ 'admin.adminCall.table.actions' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let call of adminCalls">
                <td>{{ call.createdAt | date:'medium' }}</td>
                <td>
                  <strong>{{ call.callerName }}</strong>
                  <div class="subtle">{{ call.callerEmail }}</div>
                </td>
                <td>{{ call.subject }}</td>
                <td class="subtle">{{ call.message }}</td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="startVoiceCallToCaller(call)" [disabled]="!canStartVoiceCall || !call.callerUserId">
                    {{ 'admin.voice.actions.call' | translate }}
                  </button>
                  <button class="ghost-button" type="button" (click)="openReplyComposer(call)">
                    {{ 'admin.adminCall.actions.reply' | translate }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noAdminCalls>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'admin.adminCall.empty.title' | translate }}</strong>
            <p class="subtle">{{ 'admin.adminCall.empty.subtitle' | translate }}</p>
          </div>
        </ng-template>

        <article class="empty-state" *ngIf="replyingCall as targetCall">
          <div class="section-heading">
            <div>
              <span class="eyebrow">{{ 'admin.adminCall.reply.kicker' | translate }}</span>
              <h3>{{ 'admin.adminCall.reply.title' | translate }}</h3>
              <p class="subtle">
                {{ targetCall.callerName }} ({{ targetCall.callerEmail }}) | {{ targetCall.subject }}
              </p>
            </div>
          </div>

          <form [formGroup]="replyForm" (ngSubmit)="submitReply()" class="form-grid">
            <label>
              {{ 'admin.adminCall.reply.fields.message' | translate }}
              <textarea rows="3" formControlName="message"></textarea>
              <span class="field-error" *ngIf="replyForm.controls.message.invalid && replyForm.controls.message.touched">
                {{ 'admin.adminCall.reply.errors.messageMin' | translate }}
              </span>
            </label>

            <div class="inline-actions">
              <button class="primary-button" type="submit" [disabled]="replyForm.invalid || sendingReply">
                {{ (sendingReply ? 'admin.adminCall.reply.actions.sending' : 'admin.adminCall.reply.actions.send') | translate }}
              </button>
              <button class="ghost-button" type="button" (click)="cancelReplyComposer()">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </form>
        </article>
      </article>

      <article class="shell-card" *ngIf="activeAdminSection === 'providers'">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'admin.provider.kicker' | translate }}</span>
            <h2>{{ 'admin.provider.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="providerForm" (ngSubmit)="saveProvider()" class="form-grid three-up">
          <label>
            {{ 'admin.provider.fields.name' | translate }}
            <input type="text" formControlName="name">
          </label>
          <label>
            {{ 'admin.provider.fields.taxCode' | translate }}
            <input type="text" formControlName="taxCode">
          </label>
          <label>
            {{ 'admin.provider.fields.status' | translate }}
            <select formControlName="status">
              <option *ngFor="let option of statusOptions" [value]="option">{{ statusLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.provider.fields.phone' | translate }}
            <input type="text" formControlName="phone">
          </label>
          <label>
            {{ 'admin.provider.fields.email' | translate }}
            <input type="text" formControlName="email">
          </label>
          <label>
            {{ 'admin.provider.fields.address' | translate }}
            <input type="text" formControlName="address">
          </label>
          <div class="inline-actions span-3">
            <button class="primary-button" type="submit">{{ (editingProviderId ? 'admin.provider.actions.update' : 'admin.provider.actions.create') | translate }}</button>
            <button class="ghost-button" type="button" *ngIf="editingProviderId" (click)="resetProviderForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <form [formGroup]="endpointForm" (ngSubmit)="saveEndpoint()" class="form-grid four-up">
          <label>
            {{ 'admin.endpoint.fields.provider' | translate }}
            <select formControlName="providerId">
              <option value="">{{ 'admin.endpoint.placeholder.selectProvider' | translate }}</option>
              <option *ngFor="let provider of providers" [value]="provider.id">{{ provider.name }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.endpoint.fields.endpointType' | translate }}
            <select formControlName="endpointType">
              <option *ngFor="let option of endpointTypeOptions" [value]="option">{{ endpointTypeLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.endpoint.fields.baseUrl' | translate }}
            <input type="text" formControlName="baseUrl">
          </label>
          <label>
            {{ 'admin.endpoint.fields.status' | translate }}
            <select formControlName="status">
              <option *ngFor="let option of statusOptions" [value]="option">{{ statusLabel(option) }}</option>
            </select>
          </label>
          <label class="span-4">
            {{ 'admin.endpoint.fields.authConfig' | translate }}
            <input type="text" formControlName="authConfig">
          </label>
          <div class="inline-actions span-4">
            <button class="primary-button" type="submit">
              {{ (editingEndpointId ? 'admin.endpoint.actions.update' : 'admin.endpoint.actions.add') | translate }}
            </button>
            <button class="ghost-button" type="button" *ngIf="editingEndpointId" (click)="resetEndpointForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="table-wrap" *ngIf="providers.length; else noProviders">
          <table>
            <thead>
              <tr>
                <th>{{ 'admin.provider.table.provider' | translate }}</th>
                <th>{{ 'admin.provider.table.endpoints' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let provider of providers">
                <td>
                  <strong>{{ provider.name }}</strong>
                  <div class="subtle">
                    <span class="status-chip" [ngClass]="statusToneClass(provider.status)">{{ statusLabel(provider.status) }}</span>
                  </div>
                </td>
                <td>
                  <div class="tag-list" *ngIf="provider.endpoints.length; else providerHasNoEndpoints">
                    <span class="tag-pill" *ngFor="let endpoint of provider.endpoints">
                      <span class="tag-chip">{{ endpointTypeLabel(endpoint.endpointType) }}</span>
                      <span class="tag-chip" [ngClass]="statusToneClass(endpoint.status)">{{ statusLabel(endpoint.status) }}</span>
                      <button class="ghost-button" type="button" (click)="editEndpoint(provider.id, endpoint.id)">{{ 'common.edit' | translate }}</button>
                      <button class="inline-icon" type="button" (click)="requestDeleteEndpoint(provider.id, endpoint.id)">x</button>
                    </span>
                  </div>
                  <ng-template #providerHasNoEndpoints>
                    <span class="subtle">{{ 'admin.provider.table.noEndpoints' | translate }}</span>
                  </ng-template>
                </td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="editProvider(provider)">{{ 'common.edit' | translate }}</button>
                  <button class="ghost-button danger" type="button" (click)="requestDeleteProvider(provider.id)">{{ 'common.delete' | translate }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noProviders>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'admin.provider.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>

      <article class="shell-card" *ngIf="activeAdminSection === 'locations'">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'admin.location.kicker' | translate }}</span>
            <h2>{{ 'admin.location.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="locationForm" (ngSubmit)="saveLocation()" class="form-grid three-up">
          <label>
            {{ 'admin.location.fields.name' | translate }}
            <input type="text" formControlName="name">
          </label>
          <label>
            {{ 'admin.location.fields.type' | translate }}
            <select formControlName="locationType">
              <option *ngFor="let option of locationTypeOptions" [value]="option">{{ locationTypeLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.location.fields.status' | translate }}
            <select formControlName="status">
              <option *ngFor="let option of statusOptions" [value]="option">{{ statusLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.location.fields.country' | translate }}
            <input type="text" formControlName="country">
          </label>
          <label>
            {{ 'admin.location.fields.city' | translate }}
            <input type="text" formControlName="city">
          </label>
          <div class="inline-actions span-3">
            <button class="primary-button" type="submit">{{ (editingLocationId ? 'admin.location.actions.update' : 'admin.location.actions.create') | translate }}</button>
            <button class="ghost-button" type="button" *ngIf="editingLocationId" (click)="resetLocationForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <form [formGroup]="locationCodeForm" (ngSubmit)="saveLocationCode()" class="form-grid three-up">
          <label>
            {{ 'admin.locationCode.fields.location' | translate }}
            <select formControlName="locationId">
              <option value="">{{ 'admin.locationCode.placeholder.selectLocation' | translate }}</option>
              <option *ngFor="let location of locations" [value]="location.id">{{ location.name }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.locationCode.fields.codeType' | translate }}
            <input type="text" formControlName="codeType" placeholder="IATA">
          </label>
          <label>
            {{ 'admin.locationCode.fields.codeValue' | translate }}
            <input type="text" formControlName="codeValue">
          </label>
          <div class="inline-actions span-3">
            <button class="primary-button" type="submit">
              {{ (editingLocationCodeId ? 'admin.locationCode.actions.update' : 'admin.locationCode.actions.add') | translate }}
            </button>
            <button class="ghost-button" type="button" *ngIf="editingLocationCodeId" (click)="resetLocationCodeForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="table-wrap" *ngIf="locations.length; else noLocations">
          <table>
            <thead>
              <tr>
                <th>{{ 'admin.location.table.location' | translate }}</th>
                <th>{{ 'admin.location.table.codes' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let location of locations">
                <td>
                  <strong>{{ location.name }}</strong>
                  <div class="subtle">{{ location.city || ('common.notAvailable' | translate) }} | {{ statusLabel(location.status) }}</div>
                </td>
                <td>
                  <div class="tag-list" *ngIf="location.codes.length; else locationHasNoCodes">
                    <span class="tag-pill" *ngFor="let code of location.codes">
                      <span class="tag-chip">{{ code.codeType }}</span>
                      <span class="tag-chip">{{ code.codeValue }}</span>
                      <button class="ghost-button" type="button" (click)="editLocationCode(location.id, code.id)">{{ 'common.edit' | translate }}</button>
                      <button class="inline-icon" type="button" (click)="requestDeleteLocationCode(location.id, code.id)">x</button>
                    </span>
                  </div>
                  <ng-template #locationHasNoCodes>
                    <span class="subtle">{{ 'admin.location.table.noCodes' | translate }}</span>
                  </ng-template>
                </td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="editLocation(location)">{{ 'common.edit' | translate }}</button>
                  <button class="ghost-button danger" type="button" (click)="requestDeleteLocation(location.id)">{{ 'common.delete' | translate }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noLocations>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'admin.location.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>

      <article class="shell-card" *ngIf="activeAdminSection === 'trips'">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'admin.trip.kicker' | translate }}</span>
            <h2>{{ 'admin.trip.title' | translate }}</h2>
          </div>
        </div>

        <form [formGroup]="tripForm" (ngSubmit)="saveTrip()" class="form-grid four-up">
          <label>
            {{ 'admin.trip.fields.provider' | translate }}
            <select formControlName="providerId">
              <option value="">{{ 'admin.trip.placeholder.selectProvider' | translate }}</option>
              <option *ngFor="let provider of providers" [value]="provider.id">{{ provider.name }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.trip.fields.tripType' | translate }}
            <select formControlName="tripType">
              <option *ngFor="let option of tripTypeOptions" [value]="option">{{ tripTypeLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.trip.fields.status' | translate }}
            <select formControlName="status">
              <option *ngFor="let option of tripStatusOptions" [value]="option">{{ statusLabel(option) }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.trip.fields.price' | translate }}
            <input type="number" formControlName="price">
          </label>
          <label>
            {{ 'admin.trip.fields.from' | translate }}
            <select formControlName="fromLocationId">
              <option value="">{{ 'admin.trip.placeholder.selectOrigin' | translate }}</option>
              <option *ngFor="let location of locations" [value]="location.id">{{ location.name }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.trip.fields.to' | translate }}
            <select formControlName="toLocationId">
              <option value="">{{ 'admin.trip.placeholder.selectDestination' | translate }}</option>
              <option *ngFor="let location of locations" [value]="location.id">{{ location.name }}</option>
            </select>
          </label>
          <label>
            {{ 'admin.trip.fields.departure' | translate }}
            <input type="datetime-local" formControlName="departureTime">
          </label>
          <label>
            {{ 'admin.trip.fields.arrival' | translate }}
            <input type="datetime-local" formControlName="arrivalTime">
          </label>
          <div class="inline-actions span-4">
            <button class="primary-button" type="submit">{{ (editingTripId ? 'admin.trip.actions.update' : 'admin.trip.actions.create') | translate }}</button>
            <button class="ghost-button" type="button" *ngIf="editingTripId" (click)="resetTripForm()">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>

        <div class="table-wrap" *ngIf="trips.length; else noTrips">
          <table>
            <thead>
              <tr>
                <th>{{ 'admin.trip.table.route' | translate }}</th>
                <th>{{ 'admin.trip.table.provider' | translate }}</th>
                <th>{{ 'admin.trip.table.departure' | translate }}</th>
                <th>{{ 'admin.trip.table.status' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let trip of trips">
                <td>{{ trip.fromLocation.name }} -> {{ trip.toLocation.name }}</td>
                <td>{{ trip.provider.name }}</td>
                <td>{{ trip.departureTime | date:'medium' }}</td>
                <td><span class="status-chip" [ngClass]="statusToneClass(trip.status)">{{ statusLabel(trip.status) }}</span></td>
                <td class="table-actions">
                  <button class="ghost-button" type="button" (click)="editTrip(trip)">{{ 'common.edit' | translate }}</button>
                  <button class="ghost-button danger" type="button" (click)="requestDeleteTrip(trip.id)">{{ 'common.delete' | translate }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <article class="empty-state" *ngIf="trips.length">
          <div class="section-heading">
            <div>
              <span class="eyebrow">Trip Gallery</span>
              <h3>Upload ảnh cho chuyến đi</h3>
              <p class="subtle">Cho phép upload thêm ảnh minh hoạ và xoá ảnh không còn sử dụng.</p>
            </div>
          </div>

          <div class="form-grid three-up">
            <label>
              Chọn trip
              <select [(ngModel)]="selectedTripImageTripId" [ngModelOptions]="{ standalone: true }">
                <option value="">-- Chọn chuyến đi --</option>
                <option *ngFor="let trip of trips" [value]="trip.id">
                  {{ trip.fromLocation.name }} -> {{ trip.toLocation.name }} | {{ trip.departureTime | date:'short' }}
                </option>
              </select>
            </label>
            <label>
              Thứ tự hiển thị (tự động nếu để trống)
              <input type="number" min="0" [(ngModel)]="tripImageDisplayOrder" [ngModelOptions]="{ standalone: true }">
            </label>
            <label>
              Ảnh trip
              <input #tripImageFileInput type="file" accept="image/*" (change)="onTripImageFileSelected($event)">
            </label>
          </div>

          <div class="inline-actions">
            <button class="primary-button" type="button" (click)="uploadSelectedTripImage()" [disabled]="!canUploadTripImage || uploadingTripImage">
              {{ uploadingTripImage ? 'Đang upload...' : 'Upload ảnh' }}
            </button>
            <span class="subtle" *ngIf="pendingTripImageFile">{{ pendingTripImageFile.name }}</span>
          </div>

          <div class="trip-image-gallery" *ngIf="selectedTripForImages as selectedTrip">
            <article class="trip-image-card" *ngFor="let image of selectedTrip.images || []">
              <img [src]="image.contentUrl" [alt]="image.fileName">
              <div class="trip-image-card__meta">
                <strong>{{ image.fileName }}</strong>
                <span>{{ image.sizeBytes | number }} bytes | order {{ image.displayOrder }}</span>
              </div>
              <div class="inline-actions">
                <a class="ghost-button" [href]="image.contentUrl" target="_blank" rel="noreferrer">Xem</a>
                <button class="ghost-button danger" type="button" (click)="deleteTripImage(selectedTrip.id, image)" [disabled]="deletingTripImageId === image.id">
                  {{ deletingTripImageId === image.id ? 'Đang xoá...' : 'Xoá ảnh' }}
                </button>
              </div>
            </article>
            <p class="subtle" *ngIf="!(selectedTrip.images?.length)">Trip này chưa có ảnh nào.</p>
          </div>
        </article>
        <ng-template #noTrips>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'admin.trip.empty' | translate }}</strong>
          </div>
        </ng-template>
      </article>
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
export class AdminPageComponent implements OnInit, OnDestroy {
  users: UserSummaryResponse[] = [];
  roles: RoleResponse[] = [];
  providers: ProviderResponse[] = [];
  locations: LocationResponse[] = [];
  trips: TripResponse[] = [];
  adminCalls: AdminCallResponse[] = [];
  loading = false;
  message = '';
  error = '';
  adminCallError = '';
  adminCallRealtimeConnected = false;
  sendingReply = false;
  replyingCall: AdminCallResponse | null = null;
  voiceCallState: VoiceCallState = {
    phase: 'idle',
    callId: null,
    remoteUserId: null,
    remoteUserName: null,
    localMuted: false,
    error: null
  };
  incomingVoiceInvite: VoiceCallInvite | null = null;
  confirmState: ConfirmState | null = null;
  private adminCallSubscription?: Subscription;
  private voiceStateSubscription?: Subscription;
  private voiceInviteSubscription?: Subscription;

  readonly permissionOptions = [
    'USER_PROFILE_READ',
    'USER_PROFILE_UPDATE',
    'CUSTOMER_MANAGE',
    'CUSTOMER_ACTIVITY_READ',
    'PROVIDER_MANAGE',
    'LOCATION_MANAGE',
    'TRIP_READ',
    'TRIP_MANAGE',
    'ROLE_MANAGE',
    'AUDIT_READ'
  ];

  readonly statusOptions = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];
  readonly tripStatusOptions = ['SCHEDULED', 'DELAYED', 'COMPLETED', 'CANCELLED'];
  readonly tripTypeOptions = ['ONE_WAY', 'ROUND_TRIP', 'MULTI_CITY'];
  readonly locationTypeOptions = ['AIRPORT', 'CITY', 'STATION', 'BUS_STATION', 'PORT'];
  readonly endpointTypeOptions = ['SEARCH_API', 'BOOKING_API', 'TICKETING_API', 'CANCEL_API'];
  readonly adminMenuItems: AdminMenuItem[] = [
    { key: 'access', label: 'Phân quyền', description: 'Vai trò, phân quyền, gán role user' },
    { key: 'calls', label: 'Call center', description: 'Xử lý yêu cầu gọi admin và voice call' },
    { key: 'providers', label: 'Nhà cung cấp', description: 'Quản lý nhà cung cấp và endpoint' },
    { key: 'locations', label: 'Danh mục điểm đến', description: 'Quản lý location và mã code' },
    { key: 'trips', label: 'Chuyến đi', description: 'Quản lý lịch trình và thư viện ảnh trip' }
  ];
  activeAdminSection: AdminSection = 'access';

  editingRoleId = '';
  editingProviderId = '';
  editingEndpointProviderId = '';
  editingEndpointId = '';
  editingLocationId = '';
  editingLocationCodeLocationId = '';
  editingLocationCodeId = '';
  editingTripId = '';
  selectedTripImageTripId = '';
  tripImageDisplayOrder: number | null = null;
  pendingTripImageFile: File | null = null;
  uploadingTripImage = false;
  deletingTripImageId = '';
  @ViewChild('tripImageFileInput')
  private tripImageFileInput?: ElementRef<HTMLInputElement>;

  readonly roleForm = new FormGroup({
    code: new FormControl('ROLE_SUPPORT', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    permissionCodes: new FormControl<string[]>(['TRIP_READ'], { nonNullable: true })
  });

  readonly assignmentForm = new FormGroup({
    userId: new FormControl('', { nonNullable: true }),
    roleCodes: new FormControl<string[]>([], { nonNullable: true })
  });

  readonly providerForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    taxCode: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true }),
    address: new FormControl('', { nonNullable: true }),
    status: new FormControl('ACTIVE', { nonNullable: true })
  });

  readonly endpointForm = new FormGroup({
    providerId: new FormControl('', { nonNullable: true }),
    endpointType: new FormControl('SEARCH_API', { nonNullable: true }),
    baseUrl: new FormControl('', { nonNullable: true }),
    authConfig: new FormControl('', { nonNullable: true }),
    status: new FormControl('ACTIVE', { nonNullable: true })
  });

  readonly locationForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    locationType: new FormControl('AIRPORT', { nonNullable: true }),
    country: new FormControl('', { nonNullable: true }),
    city: new FormControl('', { nonNullable: true }),
    status: new FormControl('ACTIVE', { nonNullable: true })
  });

  readonly locationCodeForm = new FormGroup({
    locationId: new FormControl('', { nonNullable: true }),
    codeType: new FormControl('IATA', { nonNullable: true }),
    codeValue: new FormControl('', { nonNullable: true })
  });

  readonly tripForm = new FormGroup({
    providerId: new FormControl('', { nonNullable: true }),
    tripType: new FormControl('ONE_WAY', { nonNullable: true }),
    fromLocationId: new FormControl('', { nonNullable: true }),
    toLocationId: new FormControl('', { nonNullable: true }),
    departureTime: new FormControl('', { nonNullable: true }),
    arrivalTime: new FormControl('', { nonNullable: true }),
    price: new FormControl(0, { nonNullable: true }),
    status: new FormControl('SCHEDULED', { nonNullable: true })
  });

  readonly replyForm = new FormGroup({
    message: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] })
  });

  constructor(
    private readonly session: SessionService,
    private readonly userService: UserService,
    private readonly providerService: ProviderService,
    private readonly locationService: LocationService,
    private readonly tripService: TripService,
    private readonly notificationService: NotificationService,
    private readonly voiceCallService: VoiceCallService,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.reloadAll();
    this.startAdminCallRealtime();
    this.startVoiceCallRealtime();
  }

  ngOnDestroy(): void {
    this.adminCallSubscription?.unsubscribe();
    this.voiceStateSubscription?.unsubscribe();
    this.voiceInviteSubscription?.unsubscribe();
  }

  reloadAll(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      users: this.userService.listUsers(),
      roles: this.userService.listRoles(),
      providers: this.providerService.listProviders(),
      locations: this.locationService.listLocations(),
      trips: this.tripService.listTrips(),
      adminCalls: this.notificationService.listAdminCalls()
    }).subscribe({
      next: ({ users, roles, providers, locations, trips, adminCalls }) => {
        this.loading = false;
        this.users = users;
        this.roles = roles;
        this.providers = providers;
        this.locations = locations;
        this.trips = trips;
        this.adminCalls = adminCalls;
        const hasSelectedTrip = trips.some((trip) => trip.id === this.selectedTripImageTripId);
        this.selectedTripImageTripId = hasSelectedTrip ? this.selectedTripImageTripId : (trips[0]?.id ?? '');
        if (!this.selectedTripImageTripId) {
          this.pendingTripImageFile = null;
          this.tripImageDisplayOrder = null;
          this.resetTripImageInput();
        }

        if (!this.endpointForm.value.providerId && providers[0]) {
          this.endpointForm.patchValue({ providerId: providers[0].id });
        }
        if (!this.locationCodeForm.value.locationId && locations[0]) {
          this.locationCodeForm.patchValue({ locationId: locations[0].id });
        }
        if (!this.tripForm.value.providerId && providers[0] && locations[0]) {
          this.tripForm.patchValue({
            providerId: providers[0].id,
            fromLocationId: locations[0].id,
            toLocationId: locations[Math.min(1, locations.length - 1)].id
          });
        }
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = getErrorMessage(error, this.t('admin.feedback.loadError'));
      }
    });
  }

  saveRole(): void {
    const payload = {
      code: this.roleForm.value.code ?? '',
      name: this.roleForm.value.name ?? '',
      description: toNullableString(this.roleForm.value.description),
      permissionCodes: toArrayValue(this.roleForm.value.permissionCodes)
    };

    const request = this.editingRoleId
      ? this.userService.updateRole(this.editingRoleId, payload)
      : this.userService.createRole(payload);

    request.subscribe({
      next: () => {
        this.message = this.editingRoleId ? this.t('admin.feedback.roleUpdated') : this.t('admin.feedback.roleCreated');
        this.resetRoleForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.roleSaveError'));
      }
    });
  }

  editRole(role: RoleResponse): void {
    this.editingRoleId = role.id;
    this.roleForm.patchValue({
      code: role.code,
      name: role.name,
      description: role.description ?? '',
      permissionCodes: role.permissions.map((permission) => permission.code)
    });
  }

  resetRoleForm(): void {
    this.editingRoleId = '';
    this.roleForm.reset({ code: 'ROLE_SUPPORT', name: '', description: '', permissionCodes: ['TRIP_READ'] });
  }

  requestDeleteRole(roleId: string): void {
    this.confirmState = {
      title: this.t('admin.role.confirmDeleteTitle'),
      message: this.t('admin.role.confirmDeleteMessage'),
      confirmLabel: this.t('admin.role.confirmDeleteAction'),
      action: () => this.userService.deleteRole(roleId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.roleDeleted');
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.roleDeleteError'));
        }
      })
    };
  }

  assignRoles(): void {
    const userId = this.assignmentForm.value.userId;
    if (!userId) {
      this.error = this.t('admin.assignment.errors.userRequired');
      return;
    }

    this.userService.assignRoles(userId, toArrayValue(this.assignmentForm.value.roleCodes)).subscribe({
      next: () => {
        this.message = this.t('admin.feedback.rolesAssigned');
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.rolesAssignError'));
      }
    });
  }

  saveProvider(): void {
    const payload = {
      name: this.providerForm.value.name ?? '',
      taxCode: toNullableString(this.providerForm.value.taxCode) ?? '',
      phone: toNullableString(this.providerForm.value.phone) ?? '',
      email: toNullableString(this.providerForm.value.email) ?? '',
      address: toNullableString(this.providerForm.value.address) ?? '',
      status: this.providerForm.value.status ?? 'ACTIVE'
    };

    const request = this.editingProviderId
      ? this.providerService.updateProvider(this.editingProviderId, payload)
      : this.providerService.createProvider(payload);

    request.subscribe({
      next: () => {
        this.message = this.editingProviderId ? this.t('admin.feedback.providerUpdated') : this.t('admin.feedback.providerCreated');
        this.resetProviderForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.providerSaveError'));
      }
    });
  }

  editProvider(provider: ProviderResponse): void {
    this.editingProviderId = provider.id;
    this.providerForm.patchValue({
      name: provider.name,
      taxCode: provider.taxCode ?? '',
      phone: provider.phone ?? '',
      email: provider.email ?? '',
      address: provider.address ?? '',
      status: provider.status
    });
  }

  resetProviderForm(): void {
    this.editingProviderId = '';
    this.providerForm.reset({ name: '', taxCode: '', phone: '', email: '', address: '', status: 'ACTIVE' });
  }

  requestDeleteProvider(providerId: string): void {
    this.confirmState = {
      title: this.t('admin.provider.confirmDeleteTitle'),
      message: this.t('admin.provider.confirmDeleteMessage'),
      confirmLabel: this.t('admin.provider.confirmDeleteAction'),
      action: () => this.providerService.deleteProvider(providerId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.providerDeleted');
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.providerDeleteError'));
        }
      })
    };
  }

  saveEndpoint(): void {
    const providerId = this.endpointForm.value.providerId;
    if (!providerId) {
      this.error = this.t('admin.endpoint.errors.providerRequired');
      return;
    }

    const payload = {
      endpointType: this.endpointForm.value.endpointType ?? '',
      baseUrl: this.endpointForm.value.baseUrl ?? '',
      authConfig: toNullableString(this.endpointForm.value.authConfig) ?? '',
      status: this.endpointForm.value.status ?? 'ACTIVE'
    };
    const request = this.editingEndpointId
      ? this.providerService.updateEndpoint(providerId, this.editingEndpointId, payload)
      : this.providerService.createEndpoint(providerId, payload);

    request.subscribe({
      next: () => {
        this.message = this.editingEndpointId ? this.t('admin.feedback.endpointUpdated') : this.t('admin.feedback.endpointCreated');
        this.resetEndpointForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.endpointCreateError'));
      }
    });
  }

  editEndpoint(providerId: string, endpointId: string): void {
    const provider = this.providers.find((item) => item.id === providerId);
    const endpoint = provider?.endpoints.find((item) => item.id === endpointId);
    if (!provider || !endpoint) {
      return;
    }

    this.editingEndpointProviderId = providerId;
    this.editingEndpointId = endpointId;
    this.endpointForm.patchValue({
      providerId,
      endpointType: endpoint.endpointType,
      baseUrl: endpoint.baseUrl,
      authConfig: endpoint.authConfig ?? '',
      status: endpoint.status
    });
  }

  resetEndpointForm(): void {
    this.editingEndpointProviderId = '';
    this.editingEndpointId = '';
    this.endpointForm.reset({
      providerId: this.providers[0]?.id ?? '',
      endpointType: 'SEARCH_API',
      baseUrl: '',
      authConfig: '',
      status: 'ACTIVE'
    });
  }

  requestDeleteEndpoint(providerId: string, endpointId: string): void {
    this.confirmState = {
      title: this.t('admin.endpoint.confirmDeleteTitle'),
      message: this.t('admin.endpoint.confirmDeleteMessage'),
      confirmLabel: this.t('admin.endpoint.confirmDeleteAction'),
      action: () => this.providerService.deleteEndpoint(providerId, endpointId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.endpointDeleted');
          if (this.editingEndpointId === endpointId) {
            this.resetEndpointForm();
          }
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.endpointDeleteError'));
        }
      })
    };
  }

  saveLocation(): void {
    const payload = {
      name: this.locationForm.value.name ?? '',
      locationType: this.locationForm.value.locationType ?? 'AIRPORT',
      country: toNullableString(this.locationForm.value.country) ?? '',
      city: toNullableString(this.locationForm.value.city) ?? '',
      status: this.locationForm.value.status ?? 'ACTIVE'
    };

    const request = this.editingLocationId
      ? this.locationService.updateLocation(this.editingLocationId, payload)
      : this.locationService.createLocation(payload);

    request.subscribe({
      next: () => {
        this.message = this.editingLocationId ? this.t('admin.feedback.locationUpdated') : this.t('admin.feedback.locationCreated');
        this.resetLocationForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.locationSaveError'));
      }
    });
  }

  editLocation(location: LocationResponse): void {
    this.editingLocationId = location.id;
    this.locationForm.patchValue({
      name: location.name,
      locationType: location.locationType,
      country: location.country ?? '',
      city: location.city ?? '',
      status: location.status
    });
  }

  resetLocationForm(): void {
    this.editingLocationId = '';
    this.locationForm.reset({ name: '', locationType: 'AIRPORT', country: '', city: '', status: 'ACTIVE' });
  }

  requestDeleteLocation(locationId: string): void {
    this.confirmState = {
      title: this.t('admin.location.confirmDeleteTitle'),
      message: this.t('admin.location.confirmDeleteMessage'),
      confirmLabel: this.t('admin.location.confirmDeleteAction'),
      action: () => this.locationService.deleteLocation(locationId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.locationDeleted');
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.locationDeleteError'));
        }
      })
    };
  }

  saveLocationCode(): void {
    const locationId = this.locationCodeForm.value.locationId;
    if (!locationId) {
      this.error = this.t('admin.locationCode.errors.locationRequired');
      return;
    }

    const payload = {
      codeType: this.locationCodeForm.value.codeType ?? 'IATA',
      codeValue: this.locationCodeForm.value.codeValue ?? ''
    };
    const request = this.editingLocationCodeId
      ? this.locationService.updateCode(locationId, this.editingLocationCodeId, payload)
      : this.locationService.createCode(locationId, payload);

    request.subscribe({
      next: () => {
        this.message = this.editingLocationCodeId ? this.t('admin.feedback.locationCodeUpdated') : this.t('admin.feedback.locationCodeCreated');
        this.resetLocationCodeForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.locationCodeCreateError'));
      }
    });
  }

  editLocationCode(locationId: string, codeId: string): void {
    const location = this.locations.find((item) => item.id === locationId);
    const code = location?.codes.find((item) => item.id === codeId);
    if (!location || !code) {
      return;
    }

    this.editingLocationCodeLocationId = locationId;
    this.editingLocationCodeId = codeId;
    this.locationCodeForm.patchValue({
      locationId,
      codeType: code.codeType,
      codeValue: code.codeValue
    });
  }

  resetLocationCodeForm(): void {
    this.editingLocationCodeLocationId = '';
    this.editingLocationCodeId = '';
    this.locationCodeForm.reset({
      locationId: this.locations[0]?.id ?? '',
      codeType: 'IATA',
      codeValue: ''
    });
  }

  requestDeleteLocationCode(locationId: string, codeId: string): void {
    this.confirmState = {
      title: this.t('admin.locationCode.confirmDeleteTitle'),
      message: this.t('admin.locationCode.confirmDeleteMessage'),
      confirmLabel: this.t('admin.locationCode.confirmDeleteAction'),
      action: () => this.locationService.deleteCode(locationId, codeId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.locationCodeDeleted');
          if (this.editingLocationCodeId === codeId) {
            this.resetLocationCodeForm();
          }
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.locationCodeDeleteError'));
        }
      })
    };
  }

  saveTrip(): void {
    const departureTime = toIsoDateTimeValue(this.tripForm.value.departureTime);
    const arrivalTime = toIsoDateTimeValue(this.tripForm.value.arrivalTime);
    const providerId = this.tripForm.value.providerId ?? '';
    const fromLocationId = this.tripForm.value.fromLocationId ?? '';
    const toLocationId = this.tripForm.value.toLocationId ?? '';

    if (!providerId || !fromLocationId || !toLocationId || !departureTime || !arrivalTime) {
      this.error = this.t('admin.trip.errors.requiredFields');
      return;
    }

    const payload = {
      providerId,
      tripType: this.tripForm.value.tripType ?? 'ONE_WAY',
      fromLocationId,
      toLocationId,
      departureTime,
      arrivalTime,
      price: Number(this.tripForm.value.price ?? 0),
      status: this.tripForm.value.status ?? 'SCHEDULED'
    };

    const request = this.editingTripId
      ? this.tripService.updateTrip(this.editingTripId, payload)
      : this.tripService.createTrip(payload);

    request.subscribe({
      next: () => {
        this.message = this.editingTripId ? this.t('admin.feedback.tripUpdated') : this.t('admin.feedback.tripCreated');
        this.resetTripForm();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.error = getErrorMessage(error, this.t('admin.feedback.tripSaveError'));
      }
    });
  }

  editTrip(trip: TripResponse): void {
    this.editingTripId = trip.id;
    this.tripForm.patchValue({
      providerId: trip.provider.id,
      tripType: trip.tripType,
      fromLocationId: trip.fromLocation.id,
      toLocationId: trip.toLocation.id,
      departureTime: toDateTimeLocalValue(trip.departureTime),
      arrivalTime: toDateTimeLocalValue(trip.arrivalTime),
      price: trip.price,
      status: trip.status
    });
  }

  resetTripForm(): void {
    this.editingTripId = '';
    this.tripForm.reset({
      providerId: this.providers[0]?.id ?? '',
      tripType: 'ONE_WAY',
      fromLocationId: this.locations[0]?.id ?? '',
      toLocationId: this.locations[Math.min(1, this.locations.length - 1)]?.id ?? '',
      departureTime: '',
      arrivalTime: '',
      price: 0,
      status: 'SCHEDULED'
    });
  }

  get selectedTripForImages(): TripResponse | null {
    if (!this.selectedTripImageTripId) {
      return null;
    }
    return this.trips.find((trip) => trip.id === this.selectedTripImageTripId) ?? null;
  }

  get canUploadTripImage(): boolean {
    return !!this.selectedTripImageTripId && !!this.pendingTripImageFile;
  }

  onTripImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    if (!file) {
      this.pendingTripImageFile = null;
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.pendingTripImageFile = null;
      this.error = 'Chỉ hỗ trợ file ảnh.';
      this.resetTripImageInput();
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.pendingTripImageFile = null;
      this.error = 'Kích thước ảnh tối đa 5MB.';
      this.resetTripImageInput();
      return;
    }

    this.error = '';
    this.pendingTripImageFile = file;
  }

  uploadSelectedTripImage(): void {
    if (!this.canUploadTripImage || !this.pendingTripImageFile || !this.selectedTripImageTripId) {
      this.error = 'Hãy chọn trip và file ảnh trước khi upload.';
      return;
    }

    this.uploadingTripImage = true;
    this.error = '';

    this.tripService.uploadTripImage(this.selectedTripImageTripId, this.pendingTripImageFile, this.tripImageDisplayOrder).subscribe({
      next: () => {
        this.uploadingTripImage = false;
        this.pendingTripImageFile = null;
        this.tripImageDisplayOrder = null;
        this.message = 'Upload ảnh trip thành công.';
        this.resetTripImageInput();
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.uploadingTripImage = false;
        this.error = getErrorMessage(error, 'Không thể upload ảnh trip.');
      }
    });
  }

  deleteTripImage(tripId: string, image: TripImageResponse): void {
    this.deletingTripImageId = image.id;
    this.error = '';

    this.tripService.deleteTripImage(tripId, image.id).subscribe({
      next: () => {
        this.deletingTripImageId = '';
        this.message = 'Đã xoá ảnh trip.';
        this.reloadAll();
      },
      error: (error: unknown) => {
        this.deletingTripImageId = '';
        this.error = getErrorMessage(error, 'Không thể xoá ảnh trip.');
      }
    });
  }

  requestDeleteTrip(tripId: string): void {
    this.confirmState = {
      title: this.t('admin.trip.confirmDeleteTitle'),
      message: this.t('admin.trip.confirmDeleteMessage'),
      confirmLabel: this.t('admin.trip.confirmDeleteAction'),
      action: () => this.tripService.deleteTrip(tripId).subscribe({
        next: () => {
          this.message = this.t('admin.feedback.tripDeleted');
          this.reloadAll();
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.t('admin.feedback.tripDeleteError'));
        }
      })
    };
  }

  reloadAdminCalls(): void {
    this.notificationService.listAdminCalls().subscribe({
      next: (calls) => {
        this.adminCalls = calls;
        if (this.replyingCall && !calls.some((call) => call.id === this.replyingCall?.id)) {
          this.cancelReplyComposer();
        }
      },
      error: (error: unknown) => {
        this.adminCallError = getErrorMessage(error, this.t('admin.adminCall.feedback.loadError'));
      }
    });
  }

  openReplyComposer(call: AdminCallResponse): void {
    this.replyingCall = call;
    this.replyForm.reset({ message: '' });
    this.adminCallError = '';
  }

  cancelReplyComposer(): void {
    this.replyingCall = null;
    this.replyForm.reset({ message: '' });
    this.sendingReply = false;
  }

  submitReply(): void {
    if (!this.replyingCall) {
      return;
    }

    if (this.replyForm.invalid) {
      this.replyForm.markAllAsTouched();
      return;
    }

    this.sendingReply = true;
    this.adminCallError = '';

    this.notificationService.replyToUserCall({
      callId: this.replyingCall.id,
      message: this.replyForm.controls.message.value
    }).subscribe({
      next: () => {
        this.sendingReply = false;
        this.message = this.t('admin.adminCall.feedback.replySent');
        this.cancelReplyComposer();
      },
      error: (error: unknown) => {
        this.sendingReply = false;
        this.adminCallError = getErrorMessage(error, this.t('admin.adminCall.feedback.replyError'));
      }
    });
  }

  get canStartVoiceCall(): boolean {
    return ['idle', 'ended', 'error'].includes(this.voiceCallState.phase);
  }

  startVoiceCallToCaller(call: AdminCallResponse): void {
    if (!call.callerUserId || !this.canStartVoiceCall) {
      return;
    }
    void this.voiceCallService.startDirectCall(call.callerUserId, call.callerName || null);
  }

  acceptIncomingVoiceCall(): void {
    void this.voiceCallService.acceptIncomingCall();
  }

  rejectIncomingVoiceCall(): void {
    this.voiceCallService.rejectIncomingCall();
  }

  toggleVoiceMute(): void {
    this.voiceCallService.toggleMute();
  }

  hangupVoiceCall(): void {
    this.voiceCallService.hangup();
  }

  voicePhaseLabel(phase: string): string {
    return this.translate.instant(`voice.phase.${phase}`);
  }

  voiceStatusToneClass(phase: string): string {
    if (phase === 'in-call') {
      return 'success';
    }
    if (phase === 'error') {
      return 'danger';
    }
    return 'warning';
  }

  closeConfirm(): void {
    this.confirmState = null;
  }

  confirmPendingAction(): void {
    const action = this.confirmState?.action;
    this.confirmState = null;
    action?.();
  }

  roleLabel(roleCode: string): string {
    return translateEnumValue(this.translate, 'role', roleCode);
  }

  permissionLabel(permissionCode: string): string {
    return translateEnumValue(this.translate, 'permission', permissionCode);
  }

  statusLabel(status: string): string {
    return translateEnumValue(this.translate, 'status', status);
  }

  tripTypeLabel(tripType: string): string {
    return translateEnumValue(this.translate, 'tripType', tripType);
  }

  locationTypeLabel(locationType: string): string {
    return translateEnumValue(this.translate, 'locationType', locationType);
  }

  endpointTypeLabel(endpointType: string): string {
    return translateEnumValue(this.translate, 'endpointType', endpointType);
  }

  permissionGroups(role: RoleResponse): Array<{ groupLabel: string; codes: string[] }> {
    const grouped = new Map<string, string[]>();

    for (const permission of role.permissions) {
      const groupLabel = translatePermissionGroup(this.translate, permission.code);
      const bucket = grouped.get(groupLabel);
      if (bucket) {
        bucket.push(permission.code);
      } else {
        grouped.set(groupLabel, [permission.code]);
      }
    }

    return Array.from(grouped.entries()).map(([groupLabel, codes]) => ({ groupLabel, codes }));
  }

  statusToneClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'ACTIVE' || normalized === 'COMPLETED' || normalized === 'UP' || normalized === 'VERIFIED') {
      return 'success';
    }

    if (normalized === 'CANCELLED' || normalized === 'REJECTED' || normalized === 'DOWN' || normalized === 'SUSPENDED') {
      return 'danger';
    }

    if (normalized === 'PENDING' || normalized === 'SCHEDULED' || normalized === 'DELAYED' || normalized === 'CHECKING') {
      return 'warning';
    }

    return 'neutral';
  }

  private startAdminCallRealtime(): void {
    this.adminCallSubscription?.unsubscribe();
    this.adminCallError = '';

    this.adminCallSubscription = this.notificationService.subscribeAdminCalls().subscribe({
      next: (event) => this.handleAdminCallRealtimeEvent(event),
      error: (error: unknown) => {
        this.adminCallRealtimeConnected = false;
        this.adminCallError = getErrorMessage(error, this.t('admin.adminCall.feedback.realtimeError'));
      }
    });
  }

  private startVoiceCallRealtime(): void {
    const user = this.session.user;
    if (!user?.id) {
      return;
    }

    this.voiceCallService.initialize(user.id, user.fullName ?? null, 'admin');
    this.voiceStateSubscription?.unsubscribe();
    this.voiceInviteSubscription?.unsubscribe();

    this.voiceStateSubscription = this.voiceCallService.state$.subscribe((state) => {
      this.voiceCallState = state;
    });

    this.voiceInviteSubscription = this.voiceCallService.incomingInvite$.subscribe((invite) => {
      this.incomingVoiceInvite = invite;
    });
  }

  private handleAdminCallRealtimeEvent(event: NotificationRealtimeEvent): void {
    if (event.category === 'SOCKET_CONNECTED') {
      this.adminCallRealtimeConnected = true;
      return;
    }

    if (event.category === 'SOCKET_DISCONNECTED') {
      this.adminCallRealtimeConnected = false;
      return;
    }

    if (event.category === 'SOCKET_ERROR') {
      this.adminCallError = this.t('admin.adminCall.feedback.realtimeError');
      return;
    }

    if (event.category === 'USER_CALL_ADMIN') {
      this.reloadAdminCalls();
    }
  }

  private t(key: string): string {
    return this.translate.instant(key);
  }

  private resetTripImageInput(): void {
    if (this.tripImageFileInput?.nativeElement) {
      this.tripImageFileInput.nativeElement.value = '';
    }
  }
}

