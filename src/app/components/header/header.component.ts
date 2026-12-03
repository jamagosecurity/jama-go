import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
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
  readonly whatsappPath = WHATSAPP_PATH;

  mobileOpen = false;
  activePath = '/';
  activeHash = '';
  openDropdown: string | null = null;
  isDesktopNav = true;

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
    this.closeMobile();
    this.cdr.markForCheck();
  };
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (this.openDropdown) {
      this.host.nativeElement.querySelector<HTMLButtonElement>('.nav-dropdown.open > button')?.focus();
      this.closeDropdown();
    } else if (this.mobileOpen) {
      this.closeMobile();
      this.host.nativeElement.querySelector<HTMLButtonElement>('.nav-toggle')?.focus();
    }
    this.cdr.markForCheck();
  };
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly navSub;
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
  }

  ngOnDestroy(): void {
    this.navSub.unsubscribe();
    if (!this.isBrowser) return;

    window.removeEventListener('hashchange', this.onHashChange);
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

  onDropdownEnter(label: string, event: PointerEvent): void {
    if (this.isDesktopNav && event.pointerType === 'mouse') {
      this.cancelHoverClose();
      this.openDropdown = label;
    }
  }

  /** Moving inside the menu (button, bridge or panel) keeps it open. */
  onDropdownOver(label: string, event: PointerEvent): void {
    if (this.isDesktopNav && event.pointerType === 'mouse' && this.openDropdown === label) this.cancelHoverClose();
  }

  /**
   * Closes a moment after the mouse really leaves. Chrome reports a "leave" when the pointer
   * crosses from the button onto the invisible bridge below it (relatedTarget is the menu
   * itself), which shut the menu before the mouse reached the links — so a leave into the
   * menu is ignored, and a short delay lets the next pointerover cancel the rest.
   */
  onDropdownLeave(event: PointerEvent): void {
    if (!this.isDesktopNav || event.pointerType !== 'mouse') return;
    const menu = event.currentTarget as HTMLElement;
    if (event.relatedTarget instanceof Node && menu.contains(event.relatedTarget)) return;
    this.cancelHoverClose();
    this.hoverCloseTimer = setTimeout(() => {
      this.hoverCloseTimer = undefined;
      this.closeDropdown();
      this.cdr.markForCheck();
    }, 160);
  }

  private hoverCloseTimer?: ReturnType<typeof setTimeout>;

  private cancelHoverClose(): void {
    if (this.hoverCloseTimer) {
      clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = undefined;
    }
  }

  onDropdownFocusOut(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.closeDropdown();
  }

  toggleDropdown(label: string, event: MouseEvent): void {
    if (this.isDesktopNav && event.detail && (event as PointerEvent).pointerType === 'mouse') {
      this.openDropdown = label;
    } else {
      this.openDropdown = this.openDropdown === label ? null : label;
    }
  }

  closeMobile(): void {
    this.mobileOpen = false;
    this.closeDropdown();
  }

  toggleMobileMenu(): void {
    this.closeDropdown();
    this.mobileOpen = !this.mobileOpen;
  }

  isDropdownOpen(label: string): boolean {
    return this.openDropdown === label;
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
