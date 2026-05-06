import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SessionService } from './core/services/session.service';
import { AppIconComponent, AppIconName } from './shared/ui/app-icon.component';

interface NavItem {
  labelKey: string;
  route: string;
  icon: AppIconName;
  exact?: boolean;
  visibility: 'all' | 'authenticated' | 'admin' | 'guest';
}

interface PageMeta {
  kickerKey: string;
  titleKey: string;
  descriptionKey: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent, TranslateModule],
  template: `
    <div class="app-shell" [class.sidebar-collapsed]="sidebarCollapsed && !isAuthRoute" [class.auth-layout]="isAuthRoute">
      <button class="shell-overlay" type="button" [class.visible]="mobileSidebarOpen" (click)="closeMenus()" aria-hidden="true" *ngIf="!isAuthRoute"></button>

      <aside class="app-sidebar" [class.collapsed]="sidebarCollapsed" [class.mobile-open]="mobileSidebarOpen" *ngIf="!isAuthRoute">
        <div class="sidebar-top">
          <a class="sidebar-brand" routerLink="/" (click)="handleNavigate()">
            <span class="brand-mark">
              <app-icon name="sparkles" [size]="18"></app-icon>
            </span>
            <div class="brand-copy">
              <strong>TingBox</strong>
              <span>{{ 'app.brand.subtitle' | translate }}</span>
            </div>
          </a>

          <button class="icon-button sidebar-toggle desktop-only" type="button" (click)="toggleSidebar()" [attr.aria-label]="sidebarToggleLabelKey | translate">
            <app-icon name="panel" [size]="18"></app-icon>
          </button>
        </div>

        <div class="sidebar-group">
          <span class="sidebar-label">{{ 'app.sidebar.workspace' | translate }}</span>
          <nav class="sidebar-nav">
            <a
              *ngFor="let item of visibleNavItems"
              class="sidebar-link"
              [routerLink]="item.route"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
              (click)="handleNavigate()"
            >
              <span class="sidebar-link__icon">
                <app-icon [name]="item.icon" [size]="18"></app-icon>
              </span>
              <span class="sidebar-link__label">{{ item.labelKey | translate }}</span>
            </a>
          </nav>
        </div>

        <div class="sidebar-card">
          <span class="status-badge">
            <span class="status-dot" [class.online]="session.isAuthenticated"></span>
            {{ (session.isAuthenticated ? 'app.sidebar.statusActive' : 'app.sidebar.statusGuest') | translate }}
          </span>
          <h3>{{ 'app.sidebar.cardTitle' | translate }}</h3>
          <p class="subtle">
            {{ 'app.sidebar.cardDescription' | translate }}
          </p>
          <div class="language-switch">
            <button class="ghost-button language-button" type="button" [class.active]="currentLanguage === 'vi'" (click)="switchLanguage('vi')">VI</button>
            <button class="ghost-button language-button" type="button" [class.active]="currentLanguage === 'en'" (click)="switchLanguage('en')">EN</button>
          </div>
          <button class="secondary-button" type="button" (click)="toggleTheme()">
            <app-icon [name]="currentTheme === 'dark' ? 'sun' : 'moon'" [size]="16"></app-icon>
            <span>{{ (currentTheme === 'dark' ? 'app.theme.switchLight' : 'app.theme.switchDark') | translate }}</span>
          </button>
        </div>
      </aside>

      <div class="shell-main" [class.auth-main]="isAuthRoute">
        <header class="app-header" *ngIf="!isAuthRoute">
          <div class="header-start">
            <button class="icon-button mobile-only" type="button" (click)="toggleMobileSidebar()" [attr.aria-label]="'app.nav.toggle' | translate">
              <app-icon name="menu" [size]="18"></app-icon>
            </button>

            <div class="header-copy">
              <span class="eyebrow">{{ currentPage.kickerKey | translate }}</span>
              <h1>{{ currentPage.titleKey | translate }}</h1>
              <p class="subtle">{{ currentPage.descriptionKey | translate }}</p>
            </div>
          </div>

          <div class="header-actions">
            <a class="command-button desktop-only" href="/swagger-ui.html" target="_blank" rel="noreferrer">
              <app-icon name="command" [size]="16"></app-icon>
              <span>{{ 'app.header.apiDocs' | translate }}</span>
            </a>

            <button class="icon-button" type="button" (click)="toggleTheme()" [attr.aria-label]="themeButtonLabelKey | translate">
              <app-icon [name]="currentTheme === 'dark' ? 'sun' : 'moon'" [size]="18"></app-icon>
            </button>

            <div class="user-menu-wrap">
              <button class="user-chip" type="button" (click)="toggleUserMenu()">
                <span class="user-avatar">{{ userInitials }}</span>
                <span class="user-chip__copy">
                  <strong>{{ session.user?.fullName || ('app.user.guestTitle' | translate) }}</strong>
                  <span>{{ session.user?.email || ('app.user.guestSubtitle' | translate) }}</span>
                </span>
                <app-icon name="chevron-down" [size]="16"></app-icon>
              </button>

              <div class="user-menu" *ngIf="menuOpen">
                <a class="user-menu__item" routerLink="/" (click)="handleNavigate()">
                  <app-icon name="home" [size]="16"></app-icon>
                  <span>{{ 'nav.overview' | translate }}</span>
                </a>
                <a class="user-menu__item" routerLink="/account" *ngIf="session.isAuthenticated" (click)="handleNavigate()">
                  <app-icon name="account" [size]="16"></app-icon>
                  <span>{{ 'app.user.accountSettings' | translate }}</span>
                </a>
                <a class="user-menu__item" routerLink="/support" *ngIf="session.isAuthenticated" (click)="handleNavigate()">
                  <app-icon name="alert" [size]="16"></app-icon>
                  <span>{{ 'app.user.callAdmin' | translate }}</span>
                </a>
                <a class="user-menu__item" routerLink="/admin" *ngIf="session.isAdmin" (click)="handleNavigate()">
                  <app-icon name="admin" [size]="16"></app-icon>
                  <span>{{ 'app.user.adminConsole' | translate }}</span>
                </a>
                <a class="user-menu__item" routerLink="/login" *ngIf="!session.isAuthenticated" (click)="handleNavigate()">
                  <app-icon name="login" [size]="16"></app-icon>
                  <span>{{ 'auth.signIn' | translate }}</span>
                </a>
                <button class="user-menu__item danger" type="button" *ngIf="session.isAuthenticated" (click)="logout()">
                  <app-icon name="logout" [size]="16"></app-icon>
                  <span>{{ 'auth.signOut' | translate }}</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main class="page-frame" [class.auth-route-frame]="isAuthRoute">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `
})
export class AppComponent implements OnInit {
  readonly navItems: NavItem[] = [
    { labelKey: 'nav.overview', route: '/', icon: 'home', exact: true, visibility: 'all' },
    { labelKey: 'nav.trips', route: '/trips', icon: 'trips', visibility: 'all' },
    { labelKey: 'nav.customers', route: '/customer', icon: 'customers', visibility: 'authenticated' },
    { labelKey: 'nav.account', route: '/account', icon: 'account', visibility: 'authenticated' },
    { labelKey: 'nav.support', route: '/support', icon: 'alert', visibility: 'authenticated' },
    { labelKey: 'nav.admin', route: '/admin', icon: 'admin', visibility: 'admin' },
    { labelKey: 'nav.login', route: '/login', icon: 'login', visibility: 'guest' }
  ];

  sidebarCollapsed = false;
  mobileSidebarOpen = false;
  menuOpen = false;
  currentTheme: 'light' | 'dark' = 'light';
  currentLanguage: 'vi' | 'en' = 'vi';

  private readonly themeStorageKey = 'tingbox-theme';
  private readonly languageStorageKey = 'tingbox-language';

  constructor(
    public readonly session: SessionService,
    private readonly router: Router,
    private readonly translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.restoreTheme();
    this.restoreLanguage();
  }

  get visibleNavItems(): NavItem[] {
    return this.navItems.filter((item) => {
      if (item.visibility === 'all') {
        return true;
      }
      if (item.visibility === 'authenticated') {
        return this.session.isAuthenticated;
      }
      if (item.visibility === 'admin') {
        return this.session.isAdmin;
      }
      return !this.session.isAuthenticated;
    });
  }

  get isAuthRoute(): boolean {
    const path = this.router.url.split('?')[0];
    return ['/login', '/register', '/activate', '/forgot-password'].includes(path);
  }

  get currentPage(): PageMeta {
    const path = this.router.url.split('?')[0];

    if (path === '/admin') {
      return {
        kickerKey: 'app.page.admin.kicker',
        titleKey: 'app.page.admin.title',
        descriptionKey: 'app.page.admin.description'
      };
    }

    if (path === '/customer') {
      return {
        kickerKey: 'app.page.customer.kicker',
        titleKey: 'app.page.customer.title',
        descriptionKey: 'app.page.customer.description'
      };
    }

    if (path === '/account') {
      return {
        kickerKey: 'app.page.account.kicker',
        titleKey: 'app.page.account.title',
        descriptionKey: 'app.page.account.description'
      };
    }

    if (path === '/support') {
      return {
        kickerKey: 'app.page.support.kicker',
        titleKey: 'app.page.support.title',
        descriptionKey: 'app.page.support.description'
      };
    }

    if (path === '/trips') {
      return {
        kickerKey: 'app.page.trip.kicker',
        titleKey: 'app.page.trip.title',
        descriptionKey: 'app.page.trip.description'
      };
    }

    return {
      kickerKey: 'app.page.home.kicker',
      titleKey: 'app.page.home.title',
      descriptionKey: 'app.page.home.description'
    };
  }

  get userInitials(): string {
    const source = String(this.session.user?.fullName || this.translate.instant('app.user.guestName'));
    return source
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  get themeButtonLabelKey(): string {
    return this.currentTheme === 'dark' ? 'app.theme.switchLightMode' : 'app.theme.switchDarkMode';
  }

  get sidebarToggleLabelKey(): string {
    return this.sidebarCollapsed ? 'app.sidebar.expand' : 'app.sidebar.collapse';
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen = !this.mobileSidebarOpen;
  }

  toggleUserMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.applyTheme();
  }

  switchLanguage(language: 'vi' | 'en'): void {
    this.currentLanguage = language;
    this.translate.use(language);
    this.writeStorage(this.languageStorageKey, language);
  }

  handleNavigate(): void {
    this.closeMenus();
  }

  closeMenus(): void {
    this.mobileSidebarOpen = false;
    this.menuOpen = false;
  }

  logout(): void {
    this.session.clear();
    this.closeMenus();
    void this.router.navigate(['/']);
  }

  private restoreTheme(): void {
    const savedTheme = this.readStorage(this.themeStorageKey);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      this.currentTheme = savedTheme;
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      this.currentTheme = 'dark';
    }

    this.applyTheme();
  }

  private restoreLanguage(): void {
    const savedLanguage = this.readStorage(this.languageStorageKey);
    if (savedLanguage === 'en' || savedLanguage === 'vi') {
      this.currentLanguage = savedLanguage;
    } else {
      this.currentLanguage = 'vi';
    }

    this.translate.setDefaultLang('vi');
    this.translate.use(this.currentLanguage);
  }

  private applyTheme(): void {
    document.documentElement.setAttribute('data-theme', this.currentTheme);
    this.writeStorage(this.themeStorageKey, this.currentTheme);
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage write errors (private mode or blocked storage).
    }
  }
}
