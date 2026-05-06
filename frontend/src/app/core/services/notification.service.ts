import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { Observable, map } from 'rxjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';
import { AdminCallReplyResponse, AdminCallResponse, ApiResponse, NotificationRealtimeEvent, UserCallAdminResponse } from '../models/app.models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  callAdmin(payload: { subject: string; message: string }): Observable<UserCallAdminResponse> {
    return this.http
      .post<ApiResponse<UserCallAdminResponse>>(`${this.apiBaseUrl}/notifications/call-admin`, payload)
      .pipe(map((response) => response.data));
  }

  listAdminCalls(): Observable<AdminCallResponse[]> {
    return this.http
      .get<ApiResponse<AdminCallResponse[]>>(`${this.apiBaseUrl}/notifications/admin-calls`)
      .pipe(map((response) => response.data));
  }

  replyToUserCall(payload: { callId: string; message: string }): Observable<AdminCallReplyResponse> {
    return this.http
      .post<ApiResponse<AdminCallReplyResponse>>(`${this.apiBaseUrl}/notifications/admin-calls/reply`, payload)
      .pipe(map((response) => response.data));
  }

  subscribeAdminCalls(): Observable<NotificationRealtimeEvent> {
    return this.subscribeTopic(environment.adminCallTopic);
  }

  subscribeUserCallReplies(userId: string): Observable<NotificationRealtimeEvent> {
    return this.subscribeTopic(`${environment.userCallTopicPrefix}/${userId}`);
  }

  private subscribeTopic(topic: string): Observable<NotificationRealtimeEvent> {
    return new Observable<NotificationRealtimeEvent>((subscriber) => {
      let topicSubscription: StompSubscription | null = null;
      const client = new Client({
        reconnectDelay: 3000,
        heartbeatIncoming: 20000,
        heartbeatOutgoing: 20000,
        webSocketFactory: () => new SockJS(environment.notificationSocketUrl),
        debug: () => {}
      });

      client.onConnect = () => {
        subscriber.next(this.statusEvent('SOCKET_CONNECTED', 'connected'));
        topicSubscription = client.subscribe(topic, (message: IMessage) => {
          const parsed = this.parseSocketMessage(message.body);
          if (parsed) {
            subscriber.next(parsed);
          }
        });
      };

      client.onStompError = (frame) => {
        const brokerMessage = frame.headers['message'] ?? 'stomp-error';
        subscriber.next(this.statusEvent('SOCKET_ERROR', brokerMessage));
      };

      client.onWebSocketClose = () => {
        subscriber.next(this.statusEvent('SOCKET_DISCONNECTED', 'disconnected'));
      };

      client.activate();

      return () => {
        topicSubscription?.unsubscribe();
        topicSubscription = null;
        void client.deactivate();
      };
    });
  }

  private parseSocketMessage(payload: string): NotificationRealtimeEvent | null {
    try {
      return JSON.parse(payload) as NotificationRealtimeEvent;
    } catch {
      return null;
    }
  }

  private statusEvent(category: string, message: string): NotificationRealtimeEvent {
    return {
      eventId: `status-${Date.now()}`,
      category,
      recipientEmail: null,
      title: category,
      message,
      actorName: null,
      actorEmail: null,
      emittedAt: new Date().toISOString()
    };
  }
}
