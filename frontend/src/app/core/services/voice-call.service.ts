import { Injectable } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { BehaviorSubject } from 'rxjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';

export type VoiceCallRole = 'user' | 'admin';
export type VoiceCallPhase = 'idle' | 'requesting-media' | 'ringing' | 'incoming' | 'connecting' | 'in-call' | 'ended' | 'error';

export interface VoiceCallState {
  phase: VoiceCallPhase;
  callId: string | null;
  remoteUserId: string | null;
  remoteUserName: string | null;
  localMuted: boolean;
  error: string | null;
}

export interface VoiceCallInvite {
  callId: string;
  fromUserId: string;
  fromName: string | null;
  emittedAt: string | null;
}

interface VoiceSignalPayload {
  type: string;
  callId: string;
  fromUserId: string;
  fromName?: string | null;
  toUserId?: string | null;
  sdp?: string | null;
  candidate?: string | null;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  emittedAt?: string | null;
}

@Injectable({ providedIn: 'root' })
export class VoiceCallService {
  private readonly stateSubject = new BehaviorSubject<VoiceCallState>({
    phase: 'idle',
    callId: null,
    remoteUserId: null,
    remoteUserName: null,
    localMuted: false,
    error: null
  });
  readonly state$ = this.stateSubject.asObservable();

  private readonly incomingInviteSubject = new BehaviorSubject<VoiceCallInvite | null>(null);
  readonly incomingInvite$ = this.incomingInviteSubject.asObservable();

  private client: Client | null = null;
  private subscriptions: StompSubscription[] = [];
  private userId: string | null = null;
  private userName: string | null = null;
  private role: VoiceCallRole | null = null;

  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private peerConnection: RTCPeerConnection | null = null;
  private readonly remoteAudio = new Audio();

  private currentCallId: string | null = null;
  private remoteUserId: string | null = null;
  private remoteUserName: string | null = null;
  private ringingTimer: number | null = null;
  private ringingPulseTimer: number | null = null;

  constructor() {
    this.remoteAudio.autoplay = true;
  }

  initialize(userId: string, userName: string | null, role: VoiceCallRole): void {
    const normalizedUserId = userId.trim();
    if (!normalizedUserId) {
      return;
    }

    const sameIdentity = this.userId === normalizedUserId && this.role === role;
    this.userId = normalizedUserId;
    this.userName = userName;
    this.role = role;

    if (sameIdentity && this.client?.active) {
      return;
    }

    this.shutdownClient();
    this.startClient();
  }

  async startOutgoingCall(): Promise<void> {
    if (!this.userId || this.isBusy()) {
      return;
    }

    const callId = this.generateCallId();
    this.currentCallId = callId;
    this.remoteUserId = null;
    this.remoteUserName = null;
    this.clearIncomingInvite();
    this.updateState({
      phase: 'requesting-media',
      callId,
      remoteUserId: null,
      remoteUserName: null,
      error: null
    });

    try {
      await this.ensureLocalStream();
      this.updateState({ phase: 'ringing' });
      this.startRinging();
    } catch {
      this.resetCallSession('error', 'Unable to access microphone.');
    }
  }

  async startDirectCall(targetUserId: string, targetUserName: string | null): Promise<void> {
    if (!this.userId || this.isBusy()) {
      return;
    }

    const normalizedTarget = targetUserId.trim();
    if (!normalizedTarget) {
      return;
    }

    const callId = this.generateCallId();
    this.currentCallId = callId;
    this.remoteUserId = normalizedTarget;
    this.remoteUserName = targetUserName;
    this.clearIncomingInvite();
    this.updateState({
      phase: 'requesting-media',
      callId,
      remoteUserId: normalizedTarget,
      remoteUserName: targetUserName,
      error: null
    });

    try {
      await this.ensureLocalStream();
      this.updateState({ phase: 'ringing' });
      this.startRinging();
    } catch {
      this.resetCallSession('error', 'Unable to access microphone.');
    }
  }

  async acceptIncomingCall(): Promise<void> {
    const invite = this.incomingInviteSubject.value;
    if (!invite || !this.userId) {
      return;
    }

    this.currentCallId = invite.callId;
    this.remoteUserId = invite.fromUserId;
    this.remoteUserName = invite.fromName ?? null;
    this.clearIncomingInvite();
    this.updateState({
      phase: 'requesting-media',
      callId: invite.callId,
      remoteUserId: invite.fromUserId,
      remoteUserName: invite.fromName ?? null,
      error: null
    });

    try {
      await this.ensureLocalStream();
      this.updateState({ phase: 'connecting' });
      this.sendSignal({
        type: 'accept',
        callId: invite.callId,
        fromUserId: this.userId,
        fromName: this.userName,
        toUserId: invite.fromUserId
      });
    } catch {
      this.sendSignal({
        type: 'reject',
        callId: invite.callId,
        fromUserId: this.userId,
        fromName: this.userName,
        toUserId: invite.fromUserId
      });
      this.resetCallSession('error', 'Unable to access microphone.');
    }
  }

  rejectIncomingCall(): void {
    const invite = this.incomingInviteSubject.value;
    if (!invite || !this.userId) {
      return;
    }

    this.sendSignal({
      type: 'reject',
      callId: invite.callId,
      fromUserId: this.userId,
      fromName: this.userName,
      toUserId: invite.fromUserId
    });
    this.clearIncomingInvite();
    this.updateState({
      phase: 'idle',
      callId: null,
      remoteUserId: null,
      remoteUserName: null,
      error: null
    });
  }

  hangup(): void {
    if (!this.userId || !this.currentCallId) {
      this.resetCallSession('idle', null);
      return;
    }

    const phase = this.stateSubject.value.phase;
    if (phase === 'ringing') {
      this.sendSignal({
        type: 'cancel-invite',
        callId: this.currentCallId,
        fromUserId: this.userId,
        fromName: this.userName,
        toUserId: this.remoteUserId
      });
    } else if (this.remoteUserId) {
      this.sendSignal({
        type: 'hangup',
        callId: this.currentCallId,
        fromUserId: this.userId,
        fromName: this.userName,
        toUserId: this.remoteUserId
      });
    }

    this.resetCallSession('ended', null);
  }

  toggleMute(): void {
    if (!this.localStream) {
      return;
    }
    const shouldMute = !this.stateSubject.value.localMuted;
    this.localStream.getAudioTracks().forEach((track) => {
      track.enabled = !shouldMute;
    });
    this.updateState({ localMuted: shouldMute });
  }

  private isBusy(): boolean {
    const phase = this.stateSubject.value.phase;
    return phase === 'ringing' || phase === 'connecting' || phase === 'in-call' || phase === 'requesting-media';
  }

  private startClient(): void {
    this.client = new Client({
      reconnectDelay: 3000,
      heartbeatIncoming: 15000,
      heartbeatOutgoing: 15000,
      webSocketFactory: () => new SockJS(environment.notificationSocketUrl),
      debug: () => {}
    });

    this.client.onConnect = () => {
      if (!this.client || !this.userId) {
        return;
      }

      this.subscribeToTopic(`${environment.voiceUserTopicPrefix}/${this.userId}`);
      if (this.role === 'admin') {
        this.subscribeToTopic(environment.voiceAdminTopic);
      }
    };

    this.client.onWebSocketClose = () => {
      if (this.stateSubject.value.phase === 'in-call' || this.stateSubject.value.phase === 'connecting') {
        this.resetCallSession('error', 'Voice channel disconnected.');
      }
    };

    this.client.activate();
  }

  private subscribeToTopic(topic: string): void {
    if (!this.client) {
      return;
    }
    const subscription = this.client.subscribe(topic, (message: IMessage) => {
      const signal = this.parseSignal(message.body);
      if (!signal) {
        return;
      }
      void this.handleSignal(signal);
    });
    this.subscriptions.push(subscription);
  }

  private parseSignal(body: string): VoiceSignalPayload | null {
    try {
      const parsed = JSON.parse(body) as VoiceSignalPayload;
      if (!parsed || typeof parsed.type !== 'string' || typeof parsed.callId !== 'string') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private async handleSignal(signal: VoiceSignalPayload): Promise<void> {
    if (!this.userId) {
      return;
    }

    switch (signal.type) {
      case 'invite':
        if (this.incomingInviteSubject.value?.callId === signal.callId) {
          return;
        }
        if (this.isBusy() || this.incomingInviteSubject.value) {
          this.sendSignal({
            type: 'reject',
            callId: signal.callId,
            fromUserId: this.userId,
            fromName: this.userName,
            toUserId: signal.fromUserId
          });
          return;
        }
        this.incomingInviteSubject.next({
          callId: signal.callId,
          fromUserId: signal.fromUserId,
          fromName: signal.fromName ?? null,
          emittedAt: signal.emittedAt ?? null
        });
        this.updateState({
          phase: 'incoming',
          callId: signal.callId,
          remoteUserId: signal.fromUserId,
          remoteUserName: signal.fromName ?? null,
          error: null
        });
        return;

      case 'cancel-invite':
        if (this.incomingInviteSubject.value?.callId === signal.callId) {
          this.clearIncomingInvite();
          this.updateState({
            phase: 'idle',
            callId: null,
            remoteUserId: null,
            remoteUserName: null,
            error: null
          });
        }
        return;

      case 'accept':
        if (this.currentCallId !== signal.callId || this.stateSubject.value.phase !== 'ringing') {
          return;
        }
        this.stopRinging();
        this.remoteUserId = signal.fromUserId;
        this.remoteUserName = signal.fromName ?? null;
        this.updateState({
          phase: 'connecting',
          remoteUserId: this.remoteUserId,
          remoteUserName: this.remoteUserName
        });
        await this.createPeerConnectionIfNeeded();
        await this.createAndSendOffer();
        return;

      case 'reject':
        if (this.currentCallId === signal.callId) {
          this.stopRinging();
          this.resetCallSession('ended', 'Call was rejected.');
        }
        return;

      case 'offer':
        if (this.currentCallId !== signal.callId || !signal.sdp) {
          return;
        }
        this.remoteUserId = signal.fromUserId;
        this.remoteUserName = signal.fromName ?? null;
        this.updateState({
          phase: 'connecting',
          remoteUserId: this.remoteUserId,
          remoteUserName: this.remoteUserName
        });
        await this.createPeerConnectionIfNeeded();
        await this.peerConnection?.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: signal.sdp }));
        await this.createAndSendAnswer();
        return;

      case 'answer':
        if (this.currentCallId !== signal.callId || !signal.sdp || !this.peerConnection) {
          return;
        }
        await this.peerConnection.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: signal.sdp }));
        return;

      case 'ice-candidate':
        if (this.currentCallId !== signal.callId || !this.peerConnection || !signal.candidate) {
          return;
        }
        await this.peerConnection.addIceCandidate(new RTCIceCandidate({
          candidate: signal.candidate,
          sdpMid: signal.sdpMid ?? null,
          sdpMLineIndex: signal.sdpMLineIndex ?? null
        }));
        return;

      case 'hangup':
        if (this.currentCallId === signal.callId) {
          this.stopRinging();
          this.resetCallSession('ended', 'Call ended by remote side.');
        }
        return;

      default:
        return;
    }
  }

  private async createPeerConnectionIfNeeded(): Promise<void> {
    if (this.peerConnection) {
      return;
    }

    if (!this.localStream) {
      await this.ensureLocalStream();
    }
    if (!this.localStream || !this.currentCallId) {
      return;
    }

    const connection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    connection.onicecandidate = (event) => {
      if (!event.candidate || !this.userId || !this.currentCallId || !this.remoteUserId) {
        return;
      }
      this.sendSignal({
        type: 'ice-candidate',
        callId: this.currentCallId,
        fromUserId: this.userId,
        fromName: this.userName,
        toUserId: this.remoteUserId,
        candidate: event.candidate.candidate,
        sdpMid: event.candidate.sdpMid,
        sdpMLineIndex: event.candidate.sdpMLineIndex
      });
    };

    connection.ontrack = (event) => {
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
      }
      event.streams[0]?.getTracks().forEach((track) => {
        this.remoteStream?.addTrack(track);
      });
      this.remoteAudio.srcObject = this.remoteStream;
      void this.remoteAudio.play().catch(() => {});
      this.updateState({ phase: 'in-call' });
    };

    connection.onconnectionstatechange = () => {
      const state = connection.connectionState;
      if (state === 'connected') {
        this.updateState({ phase: 'in-call', error: null });
        return;
      }
      if (state === 'failed' || state === 'disconnected') {
        this.resetCallSession('error', 'Voice connection failed.');
      }
    };

    this.localStream.getTracks().forEach((track) => {
      connection.addTrack(track, this.localStream as MediaStream);
    });

    this.peerConnection = connection;
  }

  private async createAndSendOffer(): Promise<void> {
    if (!this.peerConnection || !this.userId || !this.currentCallId || !this.remoteUserId) {
      return;
    }

    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    this.sendSignal({
      type: 'offer',
      callId: this.currentCallId,
      fromUserId: this.userId,
      fromName: this.userName,
      toUserId: this.remoteUserId,
      sdp: offer.sdp ?? null
    });
  }

  private async createAndSendAnswer(): Promise<void> {
    if (!this.peerConnection || !this.userId || !this.currentCallId || !this.remoteUserId) {
      return;
    }

    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    this.sendSignal({
      type: 'answer',
      callId: this.currentCallId,
      fromUserId: this.userId,
      fromName: this.userName,
      toUserId: this.remoteUserId,
      sdp: answer.sdp ?? null
    });
  }

  private async ensureLocalStream(): Promise<void> {
    if (this.localStream) {
      return;
    }
    this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.localStream.getAudioTracks().forEach((track) => {
      track.enabled = !this.stateSubject.value.localMuted;
    });
  }

  private sendSignal(payload: VoiceSignalPayload): void {
    if (!this.client?.connected) {
      return;
    }

    const outgoing: VoiceSignalPayload = {
      ...payload,
      emittedAt: new Date().toISOString()
    };

    this.client.publish({
      destination: environment.voiceSignalDestination,
      body: JSON.stringify(outgoing)
    });
  }

  private clearIncomingInvite(): void {
    this.incomingInviteSubject.next(null);
  }

  private startRinging(): void {
    this.sendInviteSignal();
    this.startRingingTimeout();
    this.clearRingingPulse();
    this.ringingPulseTimer = window.setInterval(() => {
      if (this.stateSubject.value.phase !== 'ringing') {
        return;
      }
      this.sendInviteSignal();
    }, 3000);
  }

  private stopRinging(): void {
    this.clearRingingTimeout();
    this.clearRingingPulse();
  }

  private sendInviteSignal(): void {
    if (!this.userId || !this.currentCallId) {
      return;
    }
    this.sendSignal({
      type: 'invite',
      callId: this.currentCallId,
      fromUserId: this.userId,
      fromName: this.userName,
      toUserId: this.remoteUserId
    });
  }

  private startRingingTimeout(): void {
    this.clearRingingTimeout();
    this.ringingTimer = window.setTimeout(() => {
      if (this.stateSubject.value.phase !== 'ringing') {
        return;
      }
      this.hangup();
      this.updateState({ phase: 'ended', error: 'No admin accepted the call.' });
    }, 30000);
  }

  private clearRingingTimeout(): void {
    if (this.ringingTimer) {
      window.clearTimeout(this.ringingTimer);
      this.ringingTimer = null;
    }
  }

  private clearRingingPulse(): void {
    if (this.ringingPulseTimer) {
      window.clearInterval(this.ringingPulseTimer);
      this.ringingPulseTimer = null;
    }
  }

  private resetCallSession(phase: VoiceCallPhase, error: string | null): void {
    this.stopRinging();
    this.clearIncomingInvite();
    this.peerConnection?.close();
    this.peerConnection = null;
    this.remoteStream = null;
    this.remoteAudio.srcObject = null;

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
    }
    this.localStream = null;
    this.currentCallId = null;
    this.remoteUserId = null;
    this.remoteUserName = null;

    this.updateState({
      phase,
      callId: null,
      remoteUserId: null,
      remoteUserName: null,
      error
    });
  }

  private updateState(patch: Partial<VoiceCallState>): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      ...patch
    });
  }

  private shutdownClient(): void {
    this.subscriptions.forEach((subscription) => subscription.unsubscribe());
    this.subscriptions = [];
    if (this.client) {
      void this.client.deactivate();
    }
    this.client = null;
  }

  private generateCallId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `call-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }
}
