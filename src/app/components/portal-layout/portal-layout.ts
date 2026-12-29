import { Directive, HostListener, Signal, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

/** One row of the Ctrl K screen search. */
export interface PortalScreen {
  label: string;
  group: string;
  url: string;
  query?: Record<string, string>;
}

/**
 * What the admin and staff layouts share: the sidebar groups that open themselves, the Ctrl K screen search,
 * the initials in the corner, Escape closing the phone drawer, and signing out.
 */
@Directive()
export abstract class PortalLayout {
  readonly auth = inject(AuthService);
  protected readonly router = inject(Router);

  /** "admin" or "staff": the URL prefix, and the class prefix of the screen search box. */
  protected abstract readonly portal: 'admin' | 'staff';
  /** Every screen the signed-in person can open, for the Ctrl K search. */
  abstract readonly screens: Signal<PortalScreen[]>;

  /** On a phone the sidebar is a drawer behind the menu button; on a desktop
   *  it is always on screen and this is never set. */
  readonly menuOpen = signal(false);

  // ===== Sidebar groups =====
  /** Which sidebar groups (Inventory, Quotation, Drawings) show their sub-links.
   *  The group you are working in opens itself; the arrow opens or closes the rest. */
  readonly openGroups = signal<ReadonlySet<string>>(new Set());

  isOpen(key: string): boolean {
    return this.openGroups().has(key);
  }

  toggleGroup(key: string): void {
    this.openGroups.update((open) => {
      const next = new Set(open);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  protected revealCurrentGroup(url: string): void {
    const p = this.portal;
    const groupRoutes: Record<string, RegExp> = {
      inventory: new RegExp(`^/${p}/(cameras|non-moi)(/|\\?|$)`),
      quotation: new RegExp(`^/${p}/boq(/|\\?|$)`),
      projects: new RegExp(`^/${p}/project-(quotes|inventory)(/|\\?|$)`),
      drawings: new RegExp(`^/${p}/drawings(/|\\?|$)`),
    };
    const current = Object.keys(groupRoutes).filter((key) => groupRoutes[key].test(url));
    if (current.length) this.openGroups.update((open) => new Set([...open, ...current]));
  }

  // ===== Search screens (Ctrl K) =====
  readonly screenQuery = signal('');
  readonly screenOpen = signal(false);
  readonly screenActive = signal(0);
  readonly screenMatches = computed(() => {
    const q = this.screenQuery().trim().toLowerCase();
    const all = this.screens();
    return q ? all.filter((s) => (s.label + ' ' + s.group).toLowerCase().includes(q)) : all;
  });

  @HostListener('document:keydown', ['$event'])
  onShortcut(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.querySelector<HTMLInputElement>(`.${this.portal}-screen-search input`)?.focus();
    }
  }

  onScreenKey(event: KeyboardEvent): void {
    const n = this.screenMatches().length;
    if (event.key === 'ArrowDown') { event.preventDefault(); this.screenActive.set(n ? (this.screenActive() + 1) % n : 0); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); this.screenActive.set(n ? (this.screenActive() - 1 + n) % n : 0); }
    else if (event.key === 'Enter') { const pick = this.screenMatches()[this.screenActive()]; if (pick) this.goScreen(pick); }
    else if (event.key === 'Escape') { this.screenOpen.set(false); (event.target as HTMLInputElement).blur(); }
  }

  goScreen(screen: { url: string; query?: Record<string, string> }): void {
    this.screenOpen.set(false);
    this.screenQuery.set('');
    (document.activeElement as HTMLElement | null)?.blur();
    void this.router.navigate([screen.url], { queryParams: screen.query });
  }

  closeScreensSoon(): void {
    setTimeout(() => this.screenOpen.set(false), 150);
  }

  readonly initials = computed(() => {
    const name = this.auth.currentUser()?.fullName?.trim() || (this.portal === 'admin' ? 'Admin' : 'Staff');
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  });

  @HostListener('document:keydown.escape')
  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
  }
}
