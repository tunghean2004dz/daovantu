import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription, finalize } from 'rxjs';
import { NotificationRealtimeEvent } from '../../core/models/app.models';
import { NotificationService } from '../../core/services/notification.service';
import { SessionService } from '../../core/services/session.service';
import { VoiceCallInvite, VoiceCallRole, VoiceCallService, VoiceCallState } from '../../core/services/voice-call.service';
import { getErrorMessage } from '../../core/utils/api.util';

interface SupportCallTimelineItem {
  id: string;
  direction: 'user' | 'admin';
  title: string;
  message: string;
  emittedAt: string;
  actorName: string | null;
  actorEmail: string | null;
}

@Component({
  selector: 'app-support-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslateModule],
  template: `
    <section class="stack-grid">
      <article class="shell-card form-layout narrow-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'support.meta.kicker' | translate }}</span>
            <h1>{{ 'support.meta.title' | translate }}</h1>
            <p class="subtle">{{ 'support.meta.subtitle' | translate }}</p>
          </div>
          <span class="status-chip" [class.live]="realtimeConnected">
            {{ (realtimeConnected ? 'support.realtime.connected' : 'support.realtime.connecting') | translate }}
          </span>
        </div>

        <form [formGroup]="supportForm" (ngSubmit)="submit()" class="form-grid">
          <label>
            {{ 'support.fields.subject' | translate }}
            <input type="text" formControlName="subject">
            <span class="field-error" *ngIf="supportForm.controls.subject.invalid && supportForm.controls.subject.touched">
              {{ 'support.errors.subjectMin' | translate }}
            </span>
          </label>

          <label>
            {{ 'support.fields.message' | translate }}
            <textarea formControlName="message"></textarea>
            <span class="field-error" *ngIf="supportForm.controls.message.invalid && supportForm.controls.message.touched">
              {{ 'support.errors.messageMin' | translate }}
            </span>
          </label>

          <button class="primary-button" type="submit" [disabled]="supportForm.invalid || submitting">
            {{ (submitting ? 'support.actions.sending' : 'support.actions.send') | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>

        <ul class="info-list">
          <li>{{ 'support.hints.delivery' | translate }}</li>
          <li>{{ 'support.hints.realtime' | translate }}</li>
          <li>{{ 'support.hints.scope' | translate }}</li>
        </ul>
      </article>

      <article class="shell-card form-layout narrow-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">{{ 'support.voice.kicker' | translate }}</span>
            <h2>{{ 'support.voice.title' | translate }}</h2>
            <p class="subtle">{{ 'support.voice.subtitle' | translate }}</p>
          </div>
          <span class="status-chip" [ngClass]="voiceStatusToneClass(voiceCallState.phase)">
            {{ voicePhaseLabel(voiceCallState.phase) }}
          </span>
        </div>

        <p class="feedback error" *ngIf="voiceCallState.error">{{ voiceCallState.error }}</p>

        <div class="empty-state compact-empty-state" *ngIf="incomingVoiceInvite as invite">
          <strong>{{ 'support.voice.incoming.title' | translate }}</strong>
          <p class="subtle">{{ invite.fromName || ('common.notAvailable' | translate) }}</p>
          <div class="inline-actions">
            <button class="primary-button" type="button" (click)="acceptIncomingVoiceCall()">
              {{ 'support.voice.actions.accept' | translate }}
            </button>
            <button class="ghost-button danger" type="button" (click)="rejectIncomingVoiceCall()">
              {{ 'support.voice.actions.reject' | translate }}
            </button>
          </div>
        </div>

        <div class="inline-actions" *ngIf="!incomingVoiceInvite">
          <button class="primary-button" *ngIf="!isAdminView" type="button" (click)="startVoiceCall()" [disabled]="!canStartVoiceCall">
            {{ 'support.voice.actions.callAdmin' | translate }}
          </button>
          <button class="ghost-button" type="button" (click)="toggleVoiceMute()" [disabled]="!isVoiceCallActive">
            {{ (voiceCallState.localMuted ? 'voice.actions.unmute' : 'voice.actions.mute') | translate }}
          </button>
          <button class="ghost-button danger" type="button" (click)="hangupVoiceCall()" [disabled]="!isVoiceCallActive">
            {{ 'voice.actions.hangup' | translate }}
          </button>
        </div>
      </article>

      <article class="shell-card form-layout narrow-card">
        <div>
          <span class="eyebrow">{{ 'support.conversation.kicker' | translate }}</span>
          <h2>{{ 'support.conversation.title' | translate }}</h2>
        </div>

        <div class="timeline" *ngIf="timeline.length; else noConversation">
          <div class="timeline-item" *ngFor="let item of timeline">
            <strong>
              {{ (item.direction === 'admin' ? 'support.conversation.fromAdmin' : 'support.conversation.fromYou') | translate }}
            </strong>
            <span>{{ item.title }}</span>
            <p class="subtle">{{ item.message }}</p>
            <time>{{ item.emittedAt | date:'medium' }}</time>
          </div>
        </div>
        <ng-template #noConversation>
          <div class="empty-state compact-empty-state">
            <strong>{{ 'support.conversation.empty.title' | translate }}</strong>
            <p class="subtle">{{ 'support.conversation.empty.subtitle' | translate }}</p>
          </div>
        </ng-template>
      </article>
    </section>
  `
})
export class SupportPageComponent implements OnInit, OnDestroy {
  submitting = false;
  message = '';
  error = '';
  realtimeConnected = false;
  voiceCallState: VoiceCallState = {
    phase: 'idle',
    callId: null,
    remoteUserId: null,
    remoteUserName: null,
    localMuted: false,
    error: null
  };
  incomingVoiceInvite: VoiceCallInvite | null = null;
  timeline: SupportCallTimelineItem[] = [];

  private callSubscription?: Subscription;
  private voiceStateSubscription?: Subscription;
  private voiceInviteSubscription?: Subscription;

  readonly supportForm = new FormGroup({
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10)] })
  });

  constructor(
    private readonly notificationService: NotificationService,
    private readonly session: SessionService,
    private readonly voiceCallService: VoiceCallService,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.startRealtime();
    this.startVoiceCallRealtime();
  }

  ngOnDestroy(): void {
    this.callSubscription?.unsubscribe();
    this.voiceStateSubscription?.unsubscribe();
    this.voiceInviteSubscription?.unsubscribe();
  }

  submit(): void {
    if (this.supportForm.invalid) {
      this.supportForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.message = '';
    this.error = '';
    const payload = this.supportForm.getRawValue();

    this.notificationService.callAdmin(payload)
      .pipe(finalize(() => {
        this.submitting = false;
      }))
      .subscribe({
        next: (response) => {
          this.message = this.translate.instant('support.feedback.sent', { count: response.notifiedAdminCount });
          this.prependTimeline({
            id: response.callId,
            direction: 'user',
            title: payload.subject,
            message: payload.message,
            emittedAt: response.queuedAt,
            actorName: this.session.user?.fullName ?? null,
            actorEmail: this.session.user?.email ?? null
          });
          this.supportForm.reset({ subject: '', message: '' });
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('support.feedback.error'));
        }
      });
  }

  get canStartVoiceCall(): boolean {
    return ['idle', 'ended', 'error'].includes(this.voiceCallState.phase);
  }

  get isVoiceCallActive(): boolean {
    return ['ringing', 'connecting', 'in-call'].includes(this.voiceCallState.phase);
  }

  get isAdminView(): boolean {
    return this.session.isAdmin;
  }

  startVoiceCall(): void {
    void this.voiceCallService.startOutgoingCall();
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
    return 'neutral';
  }

  private startRealtime(): void {
    const userId = this.session.user?.id;
    if (!userId) {
      return;
    }

    this.callSubscription?.unsubscribe();
    this.callSubscription = this.notificationService.subscribeUserCallReplies(userId).subscribe({
      next: (event) => this.handleRealtimeEvent(event),
      error: (error: unknown) => {
        this.realtimeConnected = false;
        this.error = getErrorMessage(error, this.translate.instant('support.feedback.realtimeError'));
      }
      });
  }

  private startVoiceCallRealtime(): void {
    const user = this.session.user;
    if (!user?.id) {
      return;
    }

    const role: VoiceCallRole = this.session.isAdmin ? 'admin' : 'user';
    this.voiceCallService.initialize(user.id, user.fullName ?? null, role);
    this.voiceStateSubscription?.unsubscribe();
    this.voiceInviteSubscription?.unsubscribe();

    this.voiceStateSubscription = this.voiceCallService.state$.subscribe((state) => {
      this.voiceCallState = state;
    });

    this.voiceInviteSubscription = this.voiceCallService.incomingInvite$.subscribe((invite) => {
      this.incomingVoiceInvite = invite;
    });
  }

  private handleRealtimeEvent(event: NotificationRealtimeEvent): void {
    if (event.category === 'SOCKET_CONNECTED') {
      this.realtimeConnected = true;
      return;
    }

    if (event.category === 'SOCKET_DISCONNECTED') {
      this.realtimeConnected = false;
      return;
    }

    if (event.category === 'SOCKET_ERROR') {
      this.realtimeConnected = false;
      this.error = this.translate.instant('support.feedback.realtimeError');
      return;
    }

    if (event.category !== 'ADMIN_CALL_REPLY') {
      return;
    }

    this.prependTimeline({
      id: event.eventId,
      direction: 'admin',
      title: event.title,
      message: event.message,
      emittedAt: event.emittedAt,
      actorName: event.actorName,
      actorEmail: event.actorEmail
    });
  }

  private prependTimeline(item: SupportCallTimelineItem): void {
    if (this.timeline.some((entry) => entry.id === item.id)) {
      return;
    }
    this.timeline = [item, ...this.timeline].slice(0, 100);
  }
}
