import { AvatarComponent } from '../../../components/avatar/avatar.component';
import { PortalLayout, PortalScreen } from '../../../components/portal-layout/portal-layout';
import { NavToggleDirective } from '../../../components/portal-layout/nav-toggle.directive';
import { ProfileLauncher } from '../../../components/profile-dialog/profile-launcher.service';
import { AfterViewInit, Component, ChangeDetectionStrategy, DestroyRef, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApprovalBellComponent } from '../../../components/approval-bell/approval-bell.component';
import { PERMISSIONS } from '../../../models/auth.model';
import { NonMoiJobBadgeService } from '../../../services/non-moi-job-badge.service';
import { MoiJobBadgeService } from '../../../services/moi-job-badge.service';
import { ClientRegistrationService } from '../../../services/client-registration.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [ApprovalBellComponent, AvatarComponent, NavToggleDirective, RouterOutlet, RouterLink, RouterLinkActive],
  providers: [{ provide: PortalLayout, useExisting: AdminLayoutComponent }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent extends PortalLayout implements OnInit, AfterViewInit {
  protected readonly portal = 'admin';
  readonly profile = inject(ProfileLauncher);

  /** Keyboard users reach the profile page the same way a click does. */
  openProfilePage(url: string): void {
    void this.profileRouter.navigateByUrl(url);
  }
  private readonly profileRouter = inject(Router);
  /** Drives the waiting-count badge on the Client Registrations row. */
  readonly registrations = inject(ClientRegistrationService);
  /** Finished Non-MOI jobs waiting for this administrator to close — the red number beside Non-MOI Jobs. */
  readonly jobBadge = inject(NonMoiJobBadgeService);
  /** Finished MOI jobs waiting to be billed — the red number beside MOI Jobs. */
  readonly moiJobBadge = inject(MoiJobBadgeService);
  readonly canMoiJobs = computed(() => this.auth.can(PERMISSIONS.moiJobManage));
  readonly canAccounts = computed(() => this.auth.can(PERMISSIONS.accountsManage));
  readonly canAdministrator = computed(() => this.auth.can(PERMISSIONS.proformaManage));
  private readonly destroyRef = inject(DestroyRef);


  /** Desktop: the sidebar folded down to its icons. Remembered on this browser only. */
  readonly collapsed = signal(AdminLayoutComponent.readCollapsed());

  toggleCollapsed(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try { localStorage.setItem('jg-sidebar-collapsed', next ? '1' : '0'); } catch { /* private window: just not remembered */ }
  }

  private static readCollapsed(): boolean {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem('jg-sidebar-collapsed') === '1'; } catch { return false; }
  }


  // ===== Page name in the top bar =====
  /** The open page's title, read from its heading so it is always exactly what the page calls itself
   *  (including changing ones like "Approved by the client"). The heading stays in the page for screen readers. */
  readonly pageTitle = signal('');
  private readonly host = inject(ElementRef<HTMLElement>);

  ngAfterViewInit(): void {
    const content = (this.host.nativeElement as HTMLElement).querySelector('.admin-content');
    if (!content || typeof MutationObserver === 'undefined') return;
    let queued = false;
    const read = () => {
      queued = false;
      const h1 = content.querySelector('h1');
      const text = (h1?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (text !== this.pageTitle()) this.pageTitle.set(text);
    };
    const observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(read); } });
    observer.observe(content, { childList: true, subtree: true, characterData: true });
    read();
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  ngOnInit(): void {
    this.registrations.refreshPendingCount();
    this.jobBadge.start();
    if (this.canMoiJobs()) this.moiJobBadge.start();

    // Picking a page in the drawer should land on that page, not leave the
    // drawer covering it.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => {
        this.menuOpen.set(false);
        this.jobBadge.refresh();
        if (this.canMoiJobs()) this.moiJobBadge.refresh();
        this.revealCurrentGroup((e as NavigationEnd).urlAfterRedirects);
      });
    this.revealCurrentGroup(this.router.url);
  }

  /** VIP nav is permission-gated; admins hold vip.manage implicitly. */
  readonly canManageVip = computed(() => this.auth.can(PERMISSIONS.vipManage));
  /** Every staff member can read the site visit reports; PDF, send back and delete stay with the office. */
  readonly canSeeSiteVisits = computed(() => this.auth.isAdmin() || this.auth.isStaff());

  // ===== Search screens (Ctrl K) =====
  /** Every screen the sidebar offers, so any of them can be reached by typing its name. */
  readonly screens = computed(() => {
    const list: PortalScreen[] = [];
    if (this.auth.isSuperAdmin()) list.push({ label: 'Dashboard', group: 'Overview', url: '/admin/dashboard' });
    list.push(
      { label: 'Staff', group: 'People', url: '/admin/staff' },
      { label: 'Add staff', group: 'People', url: '/admin/staff/new' },
      { label: 'Contacts', group: 'People', url: '/admin/contacts' },
      { label: 'Company mail', group: 'People', url: '/admin/mail' },
      { label: 'Client Registrations', group: 'People', url: '/admin/client-registrations' },
      { label: 'DIA Inspection', group: 'MOI', url: '/admin/dia' },
      { label: 'Moi Inventory', group: 'MOI', url: '/admin/cameras' },
      { label: 'MOI Jobs', group: 'MOI', url: '/admin/moi-jobs' },
      { label: 'Issue an MOI job', group: 'MOI', url: '/admin/moi-jobs/new' },
      { label: 'MOI Services (price list)', group: 'MOI', url: '/admin/moi-services' },
      { label: 'Non-MOI Jobs', group: 'Non-MOI', url: '/admin/non-moi-jobs' },
      { label: 'Issue a Non-MOI job', group: 'Non-MOI', url: '/admin/non-moi-jobs/new' },
      { label: 'Collections (cash & online)', group: 'Non-MOI', url: '/admin/collections' },
      { label: 'Non-MOI Inventory', group: 'Non-MOI', url: '/admin/non-moi' },
      { label: 'Cash handover', group: 'Accounts', url: '/admin/cash-handover' },
      { label: 'Uber bills (approve & pay back)', group: 'Accounts', url: '/admin/uber-claims' },
      { label: 'Proforma Invoice (all quotations)', group: 'Administrator', url: '/admin/all-quotations' },
      { label: 'Quotation', group: 'Quotations & documents', url: '/admin/boq' },
      { label: 'Non-MOI & Villa Quotations', group: 'Quotations & documents', url: '/admin/project-quotes' },
      { label: 'Non-MOI & Villa Inventory', group: 'Quotations & documents', url: '/admin/project-inventory' },
      { label: 'Quotations approved', group: 'Quotations & documents', url: '/admin/boq/decisions', query: { status: 'Approved' } },
      { label: 'Quotations rejected', group: 'Quotations & documents', url: '/admin/boq/decisions', query: { status: 'Rejected' } },
      { label: 'Drawings', group: 'Quotations & documents', url: '/admin/drawings' },
      { label: 'Drawings approved', group: 'Quotations & documents', url: '/admin/drawings/decisions', query: { status: 'Approved' } },
      { label: 'Drawings rejected', group: 'Quotations & documents', url: '/admin/drawings/decisions', query: { status: 'Rejected' } },
    );
    if (this.canManageVip()) list.push({ label: 'VIP Clients', group: 'Quotations & documents', url: '/admin/vip' });
    if (this.canSeeSiteVisits()) list.push({ label: 'Site visits (survey reports)', group: 'Quotations & documents', url: '/admin/site-visits' });
    list.push({ label: 'My profile', group: 'Account', url: '/admin/profile' }, { label: 'Public site', group: 'Account', url: '/' });
    return list;
  });
}
