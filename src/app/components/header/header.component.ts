import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  NgZone,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { LogoComponent } from '../logo/logo.component';
import { NAV_ITEMS, NAV_LABELS_AR } from '../../data/nav.data';
import { LanguageService } from '../../services/language.service';
import {
  isNavDropdown,
  NavDropdownItem,
  NavItem,
  NavLink,
} from '../../models/nav.model';
import { DESKTOP_MQ } from '../../utils/mega-menu.utils';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [LogoComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit, OnDestroy {
  readonly navItems = NAV_ITEMS;
  readonly language = inject(LanguageService);

  mobileOpen = false;
  activePath = '/';
  activeHash = '';
  openDropdown: string | null = null;
  isDesktopNav = true;
  scrolled = false;

  /**
   * At the top of the home page the bar is clear, sitting on the light hero. Once the page scrolls — or the
   * mobile menu opens — it becomes solid again so the links keep their background.
   */
  get overHero(): boolean {
    return this.activePath === '/' && !this.scrolled && !this.mobileOpen;
  }

  /**
   * Resolved in ngOnInit rather than as a field initialiser: the home page is
   * prerendered at build time, where there is no window and a field initialiser
   * would run during that render and crash the build.
   */
  private mediaQuery: MediaQueryList | null = null;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // These handlers are plain DOM listeners, not template bindings, so a field
  // they change never marks the view dirty — and the ancestors (AppComponent,
  // HomeComponent) are OnPush, so a tick alone never reaches this view. Each
  // one has to markForCheck() or the header keeps rendering stale state.
  private onHashChange = () => {
    this.syncNavState();
    this.cdr.markForCheck();
  };
  private onMediaChange = (e: MediaQueryListEvent) => {
    this.isDesktopNav = e.matches;
    if (e.matches) this.openDropdown = null;
    this.cdr.markForCheck();
  };
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    this.closeDropdown();
    this.cdr.markForCheck();
  };
  /**
   * Bound outside the Angular zone: scroll fires continuously and only the
   * moment the threshold is crossed is worth a round of change detection.
   */
  private onScroll = () => {
    const next = window.scrollY > 24;
    if (next === this.scrolled) return;
    this.zone.run(() => {
      this.scrolled = next;
      this.cdr.markForCheck();
    });
  };
  private readonly navSub;
  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(private readonly router: Router) {
    this.navSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.syncNavState();
        this.cdr.markForCheck();
      });
  }

  ngOnInit(): void {
    this.syncNavState();
    // Prerender renders the desktop nav, which is also the sensible default
    // before hydration on a phone: it is the markup that matches the CSS at
    // any width, and the real match is applied the moment we are in a browser.
    if (!this.isBrowser) return;

    this.mediaQuery = window.matchMedia(DESKTOP_MQ);
    this.isDesktopNav = this.mediaQuery.matches;
    window.addEventListener('hashchange', this.onHashChange);
    this.mediaQuery.addEventListener('change', this.onMediaChange);
    document.addEventListener('keydown', this.onKeyDown);

    // Reloading part-way down the page must not leave a transparent bar.
    this.scrolled = window.scrollY > 24;
    this.zone.runOutsideAngular(() =>
      window.addEventListener('scroll', this.onScroll, { passive: true }),
    );
  }

  ngOnDestroy(): void {
    this.navSub.unsubscribe();
    if (!this.isBrowser) return;

    window.removeEventListener('hashchange', this.onHashChange);
    window.removeEventListener('scroll', this.onScroll);
    this.mediaQuery?.removeEventListener('change', this.onMediaChange);
    document.removeEventListener('keydown', this.onKeyDown);
  }

  isDropdown(item: NavItem): item is NavDropdownItem {
    return isNavDropdown(item);
  }

  asColumns(children: NavLink[] | NavLink[][]): NavLink[][] {
    return children as NavLink[][];
  }

  asLinks(children: NavLink[] | NavLink[][]): NavLink[] {
    return children as NavLink[];
  }

  label(english: string): string {
    return this.language.text(english, NAV_LABELS_AR[english] ?? english);
  }

  flattenChildren(children: NavLink[] | NavLink[][]): NavLink[] {
    if (Array.isArray(children[0])) {
      return (children as NavLink[][]).flat();
    }
    return children as NavLink[];
  }

  isActive(href: string): boolean {
    if (href === '/') return this.activePath === '/' && !this.activeHash;
    if (href.startsWith('/#')) return this.activePath === '/' && this.activeHash === href.slice(1);
    return this.activePath === href || this.activePath.startsWith(`${href}/`);
  }

  childIsActive(item: NavDropdownItem): boolean {
    // Several menus link to the same page (CCTV, Access Control, Gate Barriers, MOI-SSD and AMC sit under
    // both Services and Solutions). Only the first menu, in menu order, that holds the current page lights
    // up, so two items are never highlighted at once.
    return this.activeDropdownLabel() === item.label;
  }

  private activeDropdownLabel(): string | null {
    for (const n of this.navItems) {
      if (!this.isDropdown(n)) continue;
      const siblings = this.flattenChildren(n.children);
      // A page that has its own top-level link (e.g. Contact) lights up that link only, not a
      // dropdown that also happens to point at it (Solutions → Free Consultation → /contact).
      if (siblings.some((c) => !this.hasTopLevelLink(c.href) && this.isMegaLinkActive(c, siblings))) return n.label;
    }
    return null;
  }

  private hasTopLevelLink(href: string): boolean {
    return this.navItems.some((n) => !this.isDropdown(n) && 'href' in n && n.href === href);
  }

  isMegaLinkActive(child: NavLink, siblings: NavLink[]): boolean {
    if (!this.isActive(child.href)) return false;
    const duplicates = siblings.filter((item) => item.href === child.href);
    return duplicates.length === 1;
  }

  onDropdownMouseDown(event: MouseEvent): void {
    if (this.isDesktopNav) event.preventDefault();
  }

  onDropdownEnter(label: string): void {
    if (this.isDesktopNav) return;
    this.openDropdown = label;
  }

  onDropdownLeave(): void {
    if (this.isDesktopNav) return;
    this.openDropdown = null;
  }

  toggleMobileDropdown(label: string): void {
    this.openDropdown = this.openDropdown === label ? null : label;
  }

  closeMobile(): void {
    this.mobileOpen = false;
    this.closeDropdown();
  }

  toggleMobileMenu(): void {
    this.mobileOpen = !this.mobileOpen;
  }

  isDropdownOpen(label: string): boolean {
    return !this.isDesktopNav && this.openDropdown === label;
  }

  private syncNavState(): void {
    const [path, hash = ''] = this.router.url.split('#');
    this.activePath = path || '/';
    // The router URL is the source of truth; window.location is only consulted
    // for a hash the router did not see, and only when there is a window.
    this.activeHash = hash ? `#${hash}` : this.isBrowser ? window.location.hash : '';
  }

  private closeDropdown(): void {
    this.openDropdown = null;
  }
}
