import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { HealthResponse, LocationResponse, ProviderResponse, TripResponse } from '../../core/models/app.models';
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';
import { SessionService } from '../../core/services/session.service';
import { SystemService } from '../../core/services/system.service';
import { TripService } from '../../core/services/trip.service';
import { getErrorMessage } from '../../core/utils/api.util';
import { translateEnumValue } from '../../core/utils/enum-label.util';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, FormsModule],
  template: `
    <section class="travel-home">
      <article class="travel-topbar">
        <div class="travel-topbar__left">
          <strong>1800 646 888</strong>
          <span>Hotline mien phi 24/7</span>
        </div>
        <div class="travel-topbar__right">
          <span>VND</span>
          <span>{{ healthLabel }}</span>
          <button class="ghost-button travel-topbar__refresh" type="button" (click)="loadDashboard()" [disabled]="loading">
            {{ loading ? 'Syncing...' : 'Reload data' }}
          </button>
        </div>
      </article>

      <article class="travel-hero">
        <div class="travel-hero__overlay"></div>

        <div class="travel-hero__content">
          <div class="travel-hero__copy">
            <span class="travel-kicker">He thong ban tour truc tuyen</span>
            <h1>Template trang chu customer theo phong cach travel booking</h1>
            <p>
              Tim tour trong nuoc, quoc te, combo va ve may bay tren mot giao dien tap trung.
              Du lieu tour, diem den, nha cung cap duoc lay truc tiep tu backend hien tai.
            </p>
            <div class="travel-hero__actions">
              <a class="primary-link" routerLink="/trips">Kham pha tour</a>
              <a class="secondary-link" routerLink="/account" *ngIf="session.isAuthenticated">Tai khoan cua toi</a>
              <a class="secondary-link" routerLink="/register" *ngIf="!session.isAuthenticated">Dang ky nhanh</a>
            </div>
            <div class="travel-hero__chips">
              <span>Du lich trong nuoc</span>
              <span>Du lich nuoc ngoai</span>
              <span>Dich vu le</span>
              <span>Combo tiet kiem</span>
            </div>
          </div>

          <form class="travel-search" (submit)="searchTrips($event)">
            <h2>Tim kiem hanh trinh</h2>
            <p>Tra cuu nhanh theo diem di, diem den va ngay khoi hanh.</p>

            <label>
              Hanh trinh
              <select [(ngModel)]="selectedTripType" [ngModelOptions]="{ standalone: true }">
                <option value="ALL">Tat ca</option>
                <option value="ONE_WAY">Mot chieu</option>
                <option value="ROUND_TRIP">Khu hoi</option>
                <option value="MULTI_CITY">Nhieu chang</option>
              </select>
            </label>

            <label>
              Diem di
              <select [(ngModel)]="selectedFromLocationId" [ngModelOptions]="{ standalone: true }">
                <option value="">Chon diem di</option>
                <option *ngFor="let location of locationChoices" [value]="location.id">
                  {{ location.city || location.name }}
                </option>
              </select>
            </label>

            <label>
              Diem den
              <select [(ngModel)]="selectedToLocationId" [ngModelOptions]="{ standalone: true }">
                <option value="">Chon diem den</option>
                <option *ngFor="let location of locationChoices" [value]="location.id">
                  {{ location.city || location.name }}
                </option>
              </select>
            </label>

            <label>
              Ngay khoi hanh
              <input type="date" [(ngModel)]="selectedDepartureDate" [ngModelOptions]="{ standalone: true }">
            </label>

            <button class="primary-button" type="submit">Tim kiem tour</button>
          </form>
        </div>
      </article>

      <p class="feedback error" *ngIf="error">{{ error }}</p>

      <section class="travel-stats" *ngIf="!loading; else loadingStats">
        <article class="travel-stat-card">
          <span>Trang thai he thong</span>
          <strong>{{ statusLabel(health.status) }}</strong>
        </article>
        <article class="travel-stat-card">
          <span>Tong so tour</span>
          <strong>{{ trips.length }}</strong>
        </article>
        <article class="travel-stat-card">
          <span>Nha cung cap</span>
          <strong>{{ providers.length }}</strong>
        </article>
        <article class="travel-stat-card">
          <span>Diem den</span>
          <strong>{{ locations.length }}</strong>
        </article>
      </section>
      <ng-template #loadingStats>
        <section class="travel-stats">
          <article class="travel-stat-card" *ngFor="let card of [1, 2, 3, 4]">
            <div class="skeleton-line travel-skeleton-sm"></div>
            <div class="skeleton-line travel-skeleton-lg"></div>
          </article>
        </section>
      </ng-template>

      <section class="travel-section">
        <div class="travel-section__head">
          <div>
            <span class="travel-kicker">Tour noi bat</span>
            <h2>Goi y hanh trinh ban chay</h2>
          </div>
          <a class="secondary-link" routerLink="/trips">Xem tat ca</a>
        </div>

        <div class="travel-tour-grid" *ngIf="!loading && featuredTrips.length; else noFeaturedTrips">
          <article class="travel-tour-card" *ngFor="let trip of featuredTrips">
            <div class="travel-tour-card__cover" [style.--cover-tone]="destinationTone(trip)">
              <span class="travel-status" [ngClass]="statusToneClass(trip.status)">{{ statusLabel(trip.status) }}</span>
            </div>
            <div class="travel-tour-card__body">
              <h3>{{ routeLabel(trip) }}</h3>
              <p>{{ trip.provider.name }} | {{ trip.departureTime | date:'mediumDate' }}</p>
              <div class="travel-tour-card__meta">
                <strong>{{ formatCurrency(trip.price) }}</strong>
                <span>{{ trip.tripType | lowercase }}</span>
              </div>
            </div>
          </article>
        </div>
        <ng-template #noFeaturedTrips>
          <div class="empty-state" *ngIf="!loading">
            <strong>Chua co tour nao trong kho du lieu.</strong>
            <p class="subtle">Hay them trip o trang Admin de day du giao dien customer.</p>
          </div>
        </ng-template>
      </section>

      <section class="travel-section">
        <div class="travel-section__head">
          <div>
            <span class="travel-kicker">Uu dai dac biet</span>
            <h2>Chuong trinh khuyen mai theo mua</h2>
          </div>
        </div>

        <div class="travel-promo-grid">
          <article class="travel-promo-card tone-sun">
            <h3>Summer Sale</h3>
            <p>Giam den 30% cho tour bien va tour gia dinh.</p>
            <a routerLink="/trips">Xem uu dai</a>
          </article>
          <article class="travel-promo-card tone-ocean">
            <h3>Combo Flight + Hotel</h3>
            <p>Dat combo de tiet kiem chi phi va gom lich trinh.</p>
            <a routerLink="/trips">Dat combo</a>
          </article>
          <article class="travel-promo-card tone-night">
            <h3>Early Bird</h3>
            <p>Dat truoc 45 ngay de nhan gia tot cho mua cao diem.</p>
            <a routerLink="/trips">Dat som</a>
          </article>
        </div>
      </section>

      <section class="travel-section split">
        <article class="travel-subsection">
          <div class="travel-section__head">
            <div>
              <span class="travel-kicker">Diem den</span>
              <h2>Thanh pho duoc quan tam</h2>
            </div>
          </div>
          <div class="travel-destination-grid" *ngIf="topLocations.length; else noLocations">
            <article class="travel-destination-card" *ngFor="let location of topLocations">
              <h3>{{ location.city || location.name }}</h3>
              <p>{{ location.country || 'N/A' }}</p>
              <span>{{ locationTypeLabel(location.locationType) }}</span>
            </article>
          </div>
          <ng-template #noLocations>
            <div class="empty-state">
              <strong>Chua co diem den.</strong>
            </div>
          </ng-template>
        </article>

        <article class="travel-subsection">
          <div class="travel-section__head">
            <div>
              <span class="travel-kicker">Thuong hieu dong hanh</span>
              <h2>Nha cung cap uy tin</h2>
            </div>
            <a class="secondary-link" routerLink="/admin" *ngIf="session.isAdmin">Quan ly provider</a>
          </div>
          <div class="travel-provider-grid" *ngIf="topProviders.length; else noProviders">
            <article class="travel-provider-card" *ngFor="let provider of topProviders">
              <span class="travel-provider-card__logo">{{ providerInitials(provider.name) }}</span>
              <div>
                <h3>{{ provider.name }}</h3>
                <p>{{ provider.endpoints.length }} endpoint | {{ statusLabel(provider.status) }}</p>
              </div>
            </article>
          </div>
          <ng-template #noProviders>
            <div class="empty-state">
              <strong>Chua co nha cung cap.</strong>
            </div>
          </ng-template>
        </article>
      </section>

      <section class="travel-service-grid">
        <article class="travel-service-card">
          <h3>Tu van lich trinh</h3>
          <p>Tu van nhanh theo hotline 24/7 va kenh ho tro realtime.</p>
        </article>
        <article class="travel-service-card">
          <h3>Thanh toan linh hoat</h3>
          <p>Ho tro da kenh thanh toan, linh hoat theo tung loai tour.</p>
        </article>
        <article class="travel-service-card">
          <h3>Cap nhat lien tuc</h3>
          <p>Du lieu chuyen di va trang thai duoc dong bo tu backend.</p>
        </article>
      </section>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .travel-home {
      display: grid;
      gap: 1.4rem;
    }

    .travel-home > * {
      animation: travel-fade-up 460ms ease both;
    }

    .travel-home > *:nth-child(2) {
      animation-delay: 60ms;
    }

    .travel-home > *:nth-child(3) {
      animation-delay: 120ms;
    }

    .travel-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.8rem 1rem;
      border-radius: 1rem;
      background: linear-gradient(90deg, rgba(255, 125, 42, 0.16), rgba(255, 255, 255, 0.95));
      border: 1px solid rgba(255, 125, 42, 0.24);
      box-shadow: 0 10px 22px rgba(15, 23, 42, 0.08);
    }

    .travel-topbar__left,
    .travel-topbar__right {
      display: flex;
      align-items: center;
      gap: 0.8rem;
      flex-wrap: wrap;
    }

    .travel-topbar__left strong {
      color: #0c3c66;
      letter-spacing: 0.02em;
    }

    .travel-topbar__refresh {
      min-height: 2.15rem;
      padding-inline: 0.85rem;
    }

    .travel-hero {
      position: relative;
      overflow: hidden;
      border-radius: 1.6rem;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background:
        radial-gradient(circle at 18% 22%, rgba(255, 197, 99, 0.36), transparent 42%),
        radial-gradient(circle at 78% 8%, rgba(50, 126, 220, 0.42), transparent 46%),
        linear-gradient(135deg, #0d3f69 0%, #1c6e99 42%, #ff8a3d 100%);
      box-shadow: 0 26px 56px rgba(10, 41, 73, 0.28);
    }

    .travel-hero__overlay {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        linear-gradient(120deg, rgba(7, 30, 52, 0.7) 0%, rgba(7, 30, 52, 0.28) 45%, rgba(255, 144, 60, 0.2) 100%);
    }

    .travel-hero__content {
      position: relative;
      z-index: 1;
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(20rem, 0.9fr);
      gap: 1.4rem;
      padding: 1.6rem;
    }

    .travel-hero__copy {
      display: grid;
      align-content: start;
      gap: 1rem;
      color: #f8fafc;
    }

    .travel-kicker {
      display: inline-flex;
      width: fit-content;
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.25);
      color: #fff;
    }

    .travel-hero h1 {
      font-size: clamp(1.8rem, 3vw, 2.65rem);
      line-height: 1.1;
      margin: 0;
      color: #fff;
      max-width: 28rem;
    }

    .travel-hero p {
      margin: 0;
      max-width: 33rem;
      color: rgba(240, 249, 255, 0.9);
      line-height: 1.65;
    }

    .travel-hero__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: 0.35rem;
    }

    .travel-hero__chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 0.4rem;
    }

    .travel-hero__chips span {
      padding: 0.45rem 0.7rem;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.26);
      background: rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      font-size: 0.82rem;
      font-weight: 600;
    }

    .travel-search {
      display: grid;
      gap: 0.85rem;
      align-content: start;
      padding: 1.1rem;
      border-radius: 1.1rem;
      background: rgba(255, 255, 255, 0.96);
      border: 1px solid rgba(148, 163, 184, 0.32);
      box-shadow: 0 20px 38px rgba(3, 25, 46, 0.22);
      color: #0f172a;
    }

    .travel-search h2 {
      margin: 0;
      font-size: 1.24rem;
      color: #0c3c66;
      letter-spacing: -0.02em;
    }

    .travel-search p {
      margin: 0;
      color: #475569;
      font-size: 0.88rem;
      line-height: 1.5;
    }

    .travel-search label {
      gap: 0.4rem;
      font-size: 0.84rem;
      color: #334155;
    }

    .travel-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .travel-stat-card {
      padding: 1rem;
      border-radius: 1rem;
      border: 1px solid rgba(255, 129, 45, 0.2);
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(255, 245, 234, 0.8));
      box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
      display: grid;
      gap: 0.5rem;
    }

    .travel-stat-card span {
      color: #64748b;
      font-size: 0.81rem;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      font-weight: 700;
    }

    .travel-stat-card strong {
      font-size: clamp(1.3rem, 2vw, 1.8rem);
      color: #0c3c66;
      line-height: 1;
    }

    .travel-section {
      display: grid;
      gap: 1rem;
      padding: 1.15rem;
      border-radius: 1.1rem;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
    }

    .travel-section.split {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
      padding: 0;
      background: transparent;
      border: 0;
      box-shadow: none;
    }

    .travel-subsection {
      display: grid;
      gap: 0.95rem;
      padding: 1.15rem;
      border-radius: 1.1rem;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
    }

    .travel-section__head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
    }

    .travel-section__head h2 {
      margin: 0.35rem 0 0;
      color: #0c3c66;
      font-size: clamp(1.1rem, 2vw, 1.5rem);
    }

    .travel-tour-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.9rem;
    }

    .travel-tour-card {
      border-radius: 1rem;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: #fff;
      box-shadow: 0 14px 30px rgba(15, 23, 42, 0.1);
      transition: transform 160ms ease, box-shadow 160ms ease;
    }

    .travel-tour-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 18px 34px rgba(15, 23, 42, 0.15);
    }

    .travel-tour-card__cover {
      --cover-tone: linear-gradient(135deg, #0c4a6e 0%, #0ea5e9 100%);
      min-height: 7rem;
      padding: 0.8rem;
      display: flex;
      align-items: flex-start;
      justify-content: flex-end;
      background: var(--cover-tone);
    }

    .travel-status {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.35rem 0.6rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.2);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.32);
      backdrop-filter: blur(3px);
    }

    .travel-status.success {
      background: rgba(16, 185, 129, 0.2);
      border-color: rgba(16, 185, 129, 0.4);
    }

    .travel-status.warning {
      background: rgba(245, 158, 11, 0.2);
      border-color: rgba(245, 158, 11, 0.38);
    }

    .travel-status.danger {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.36);
    }

    .travel-tour-card__body {
      display: grid;
      gap: 0.55rem;
      padding: 0.9rem;
    }

    .travel-tour-card__body h3 {
      margin: 0;
      color: #0f172a;
      font-size: 0.98rem;
      line-height: 1.3;
    }

    .travel-tour-card__body p {
      margin: 0;
      color: #64748b;
      font-size: 0.84rem;
    }

    .travel-tour-card__meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.7rem;
    }

    .travel-tour-card__meta strong {
      color: #e45d0e;
      font-size: 1rem;
    }

    .travel-tour-card__meta span {
      color: #475569;
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-weight: 700;
    }

    .travel-promo-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .travel-promo-card {
      display: grid;
      gap: 0.65rem;
      padding: 1rem;
      border-radius: 1rem;
      color: #fff;
      box-shadow: 0 16px 28px rgba(15, 23, 42, 0.14);
    }

    .travel-promo-card h3 {
      margin: 0;
      font-size: 1.06rem;
    }

    .travel-promo-card p {
      margin: 0;
      color: rgba(255, 255, 255, 0.9);
      line-height: 1.6;
      font-size: 0.9rem;
    }

    .travel-promo-card a {
      width: fit-content;
      padding: 0.42rem 0.72rem;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.36);
      background: rgba(255, 255, 255, 0.14);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .travel-promo-card.tone-sun {
      background: linear-gradient(135deg, #f97316 0%, #fb923c 100%);
    }

    .travel-promo-card.tone-ocean {
      background: linear-gradient(135deg, #0e7490 0%, #06b6d4 100%);
    }

    .travel-promo-card.tone-night {
      background: linear-gradient(135deg, #1d4ed8 0%, #312e81 100%);
    }

    .travel-destination-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.8rem;
    }

    .travel-destination-card {
      padding: 0.85rem;
      border-radius: 0.9rem;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(232, 248, 255, 0.8));
      display: grid;
      gap: 0.4rem;
    }

    .travel-destination-card h3 {
      margin: 0;
      font-size: 0.98rem;
      color: #0f172a;
    }

    .travel-destination-card p,
    .travel-destination-card span {
      margin: 0;
      color: #475569;
      font-size: 0.82rem;
    }

    .travel-provider-grid {
      display: grid;
      gap: 0.7rem;
    }

    .travel-provider-card {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      border-radius: 0.9rem;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.99), rgba(255, 241, 230, 0.84));
    }

    .travel-provider-card__logo {
      width: 2.3rem;
      height: 2.3rem;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #fff;
      background: linear-gradient(135deg, #0e7490 0%, #f97316 100%);
    }

    .travel-provider-card h3 {
      margin: 0;
      color: #0f172a;
      font-size: 0.93rem;
    }

    .travel-provider-card p {
      margin: 0.2rem 0 0;
      color: #475569;
      font-size: 0.8rem;
    }

    .travel-service-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.9rem;
    }

    .travel-service-card {
      padding: 1rem;
      border-radius: 1rem;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.97), rgba(238, 248, 255, 0.78));
      box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
      display: grid;
      gap: 0.55rem;
    }

    .travel-service-card h3 {
      margin: 0;
      color: #0c3c66;
      font-size: 1rem;
    }

    .travel-service-card p {
      margin: 0;
      color: #475569;
      line-height: 1.62;
      font-size: 0.88rem;
    }

    .travel-skeleton-sm {
      width: 5rem;
      height: 0.8rem;
    }

    .travel-skeleton-lg {
      width: 6.2rem;
      height: 1.7rem;
    }

    @keyframes travel-fade-up {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (max-width: 1200px) {
      .travel-tour-grid,
      .travel-promo-grid,
      .travel-service-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 980px) {
      .travel-hero__content,
      .travel-section.split,
      .travel-stats {
        grid-template-columns: 1fr;
      }

      .travel-topbar {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media (max-width: 720px) {
      .travel-tour-grid,
      .travel-promo-grid,
      .travel-service-grid,
      .travel-destination-grid {
        grid-template-columns: 1fr;
      }

      .travel-hero__content {
        padding: 1rem;
      }

      .travel-search {
        padding: 0.9rem;
      }
    }
  `]
})
export class HomePageComponent implements OnInit {
  loading = false;
  error = '';
  health: HealthResponse = { status: 'CHECKING' };
  trips: TripResponse[] = [];
  providers: ProviderResponse[] = [];
  locations: LocationResponse[] = [];

  selectedTripType = 'ALL';
  selectedFromLocationId = '';
  selectedToLocationId = '';
  selectedDepartureDate = '';

  get featuredTrips(): TripResponse[] {
    return this.trips.slice(0, 6);
  }

  get topLocations(): LocationResponse[] {
    return this.locations.slice(0, 6);
  }

  get topProviders(): ProviderResponse[] {
    return this.providers.slice(0, 6);
  }

  get locationChoices(): LocationResponse[] {
    return this.locations;
  }

  get healthLabel(): string {
    return this.health.status === 'UP'
      ? 'Backend san sang'
      : 'Dang kiem tra backend';
  }

  constructor(
    public readonly session: SessionService,
    private readonly router: Router,
    private readonly tripService: TripService,
    private readonly providerService: ProviderService,
    private readonly locationService: LocationService,
    private readonly systemService: SystemService,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      health: this.systemService.health().pipe(catchError(() => of<HealthResponse>({ status: 'DOWN' }))),
      trips: this.tripService.listTrips().pipe(catchError(() => of<TripResponse[]>([]))),
      providers: this.providerService.listProviders().pipe(catchError(() => of<ProviderResponse[]>([]))),
      locations: this.locationService.listLocations().pipe(catchError(() => of<LocationResponse[]>([])))
    })
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: ({ health, trips, providers, locations }) => {
          this.health = health;
          this.trips = trips;
          this.providers = providers;
          this.locations = locations;

          if (!this.selectedFromLocationId && locations.length > 0) {
            this.selectedFromLocationId = locations[0].id;
          }

          if (!this.selectedToLocationId && locations.length > 1) {
            this.selectedToLocationId = locations[1].id;
          } else if (!this.selectedToLocationId && locations.length === 1) {
            this.selectedToLocationId = locations[0].id;
          }
        },
        error: (error: unknown) => {
          this.error = getErrorMessage(error, this.translate.instant('home.errors.load'));
        }
      });
  }

  searchTrips(event: Event): void {
    event.preventDefault();
    void this.router.navigate(['/trips'], {
      queryParams: {
        tripType: this.selectedTripType !== 'ALL' ? this.selectedTripType : undefined,
        fromLocationId: this.selectedFromLocationId || undefined,
        toLocationId: this.selectedToLocationId || undefined,
        departureDate: this.selectedDepartureDate || undefined
      }
    });
  }

  routeLabel(trip: TripResponse): string {
    const from = trip.fromLocation.city || trip.fromLocation.name;
    const to = trip.toLocation.city || trip.toLocation.name;
    return `${from} -> ${to}`;
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  destinationTone(trip: TripResponse): string {
    const seed = `${trip.fromLocation.name}-${trip.toLocation.name}`;
    const palettes = [
      'linear-gradient(135deg, #f97316 0%, #fb923c 100%)',
      'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)',
      'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
      'linear-gradient(135deg, #059669 0%, #14b8a6 100%)',
      'linear-gradient(135deg, #0f766e 0%, #0891b2 100%)',
      'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)'
    ];
    const index = this.hashSeed(seed) % palettes.length;
    return palettes[index];
  }

  providerInitials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  statusLabel(value: string): string {
    return translateEnumValue(this.translate, 'status', value);
  }

  locationTypeLabel(value: string): string {
    return translateEnumValue(this.translate, 'locationType', value);
  }

  statusToneClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'ACTIVE' || normalized === 'COMPLETED' || normalized === 'UP') {
      return 'success';
    }

    if (normalized === 'CANCELLED' || normalized === 'DOWN' || normalized === 'SUSPENDED') {
      return 'danger';
    }

    return 'warning';
  }

  private hashSeed(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash << 5) - hash + value.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }
}
