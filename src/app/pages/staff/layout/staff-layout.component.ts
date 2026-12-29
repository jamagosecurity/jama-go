import { AvatarComponent } from '../../../components/avatar/avatar.component';
import { PortalLayout, PortalScreen } from '../../../components/portal-layout/portal-layout';
import { NavToggleDirective } from '../../../components/portal-layout/nav-toggle.directive';
import { ProfileLauncher } from '../../../components/profile-dialog/profile-launcher.service';
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApprovalBellComponent } from '../../../components/approval-bell/approval-bell.component';
import { PERMISSIONS } from '../../../models/auth.model';
import { NonMoiJobBadgeService } from '../../../services/non-moi-job-badge.service';
import { MoiJobBadgeService } from '../../../services/moi-job-badge.service';

@Component({
  selector: 'app-staff-layout',
  standalone: true,
  imports: [ApprovalBellComponent, AvatarComponent, NavToggleDirective, RouterOutlet, RouterLink, RouterLinkActive],
  providers: [{ provide: PortalLayout, useExisting: StaffLayoutComponent }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './staff-layout.component.html',
  styleUrl: './staff-layout.component.css',
})
export class StaffLayoutComponent extends PortalLayout implements OnInit, AfterViewInit {
  protected readonly portal = 'staff';
  readonly profile = inject(ProfileLauncher);

  /** Keyboard users reach the profile page the same way a click does. */
  openProfilePage(url: string): void {
    void this.profileRouter.navigateByUrl(url);
  }
  private readonly profileRouter = inject(Router);
  /** Finished Non-MOI jobs waiting for this person to close — the red number beside Non-MOI Jobs. */
  readonly jobBadge = inject(NonMoiJobBadgeService);
  /** Finished MOI jobs waiting to be billed — the red number beside MOI Jobs. */
  readonly moiJobBadge = inject(MoiJobBadgeService);
  private readonly destroyRef = inject(DestroyRef);


  /** Desktop: the sidebar hidden so the page gets the full width. Remembered on this browser (shared with the admin console). */
  readonly collapsed = signal(StaffLayoutComponent.readCollapsed());

  toggleCollapsed(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try { localStorage.setItem('jg-sidebar-collapsed', next ? '1' : '0'); } catch { /* private window: just not remembered */ }
  }

  private static readCollapsed(): boolean {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem('jg-sidebar-collapsed') === '1'; } catch { return false; }
  }

  // ===== Page name in the top bar (read from the page's own heading) =====
  readonly pageTitle = signal('');
  /** Collections lives under Non-MOI Jobs' address; only one of the two links should light up. */
  readonly onCollections = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  ngAfterViewInit(): void {
    const content = (this.host.nativeElement as HTMLElement).querySelector('.staff-content');
    if (!content || typeof MutationObserver === 'undefined') return;
    let queued = false;
    const read = () => {
      queued = false;
      const text = (content.querySelector('h1')?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (text !== this.pageTitle()) this.pageTitle.set(text);
    };
    const observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(read); } });
    observer.observe(content, { childList: true, subtree: true, characterData: true });
    read();
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  // ===== Search screens (Ctrl K): only the screens this person can open =====
  readonly screens = computed(() => {
    const list: PortalScreen[] = [
      { label: 'My dashboard', group: 'Home', url: '/staff' },
    ];
    if (this.canUploadDia()) list.push({ label: 'DIA Inspection', group: 'MOI', url: '/staff/dia' });
    if (this.canManageCameras()) list.push({ label: 'Moi Inventory', group: 'MOI', url: '/staff/cameras' });
    if (this.canMoiJobs()) list.push(
      { label: 'MOI Jobs', group: 'MOI', url: '/staff/moi-jobs' },
      { label: 'Issue an MOI job', group: 'MOI', url: '/staff/moi-jobs/new' },
      { label: 'MOI Services (price list)', group: 'MOI', url: '/staff/moi-services' },
    );
    if (this.canMoiJobs() && !this.canIssueJobs()) list.push({ label: 'Collections (cash & online)', group: 'MOI', url: '/staff/collections' });
    if (this.canIssueJobs()) list.push(
      { label: 'Non-MOI Jobs', group: 'Non-MOI', url: '/staff/non-moi-jobs' },
      { label: 'Issue a Non-MOI job', group: 'Non-MOI', url: '/staff/non-moi-jobs/new' },
      { label: 'Non-MOI Inventory', group: 'Non-MOI', url: '/staff/non-moi' },
      { label: 'Collections (cash & online)', group: 'Non-MOI', url: '/staff/collections' },
    );
    list.push({ label: 'My Uber bills', group: 'Expenses', url: '/staff/uber-bills' });
    if (this.canAccounts()) list.push(
      { label: 'Cash handover', group: 'Accounts', url: '/staff/cash-handover' },
      { label: 'Uber bills (approve & pay back)', group: 'Accounts', url: '/staff/uber-claims' },
    );
    if (this.canAdministrator()) list.push({ label: 'Proforma Invoice (all quotations)', group: 'Administrator', url: '/staff/all-quotations' });
    if (this.canSeeBoq()) list.push({ label: 'Quotation', group: 'Quotations & documents', url: '/staff/boq' });
    if (this.canSeeSiteVisits()) list.push({ label: 'Site visits (survey reports)', group: 'Quotations & documents', url: '/staff/site-visits' });
    if (this.canSeeProjectQuotes()) list.push({ label: 'Non-MOI & Villa Quotations', group: 'Quotations & documents', url: '/staff/project-quotes' });
    if (this.canManageProjectInventory()) list.push({ label: 'Non-MOI & Villa Inventory', group: 'Quotations & documents', url: '/staff/project-inventory' });
    if (this.canSeeDrawings()) list.push({ label: 'Drawings', group: 'Quotations & documents', url: '/staff/drawings' });
    if (this.canManageVip()) list.push({ label: 'VIP Clients', group: 'Quotations & documents', url: '/staff/vip' });
    if (this.canReadMail()) list.push({ label: this.ownMailOnly() ? 'My email' : 'Company mail', group: 'Communication', url: '/staff/mail' });
    list.push({ label: 'My profile', group: 'Account', url: '/staff/profile' });
    return list;
  });


  ngOnInit(): void {
    if (this.canIssueJobs()) this.jobBadge.start();
    if (this.canMoiJobs()) this.moiJobBadge.start();
    // Picking a page in the drawer should land on that page, not leave the
    // drawer covering it.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => {
        this.menuOpen.set(false);
        if (this.canIssueJobs()) this.jobBadge.refresh();
        if (this.canMoiJobs()) this.moiJobBadge.refresh();
        this.revealCurrentGroup((e as NavigationEnd).urlAfterRedirects);
        this.onCollections.set((e as NavigationEnd).urlAfterRedirects.startsWith('/staff/non-moi-jobs/collections'));
      });
    this.revealCurrentGroup(this.router.url);
    this.onCollections.set(this.router.url.startsWith('/staff/non-moi-jobs/collections'));
  }

  /** Drives the DIA nav item. currentUser is a signal, so revoking the grant
   *  removes the link on the next session refresh without a reload. */
  readonly canUploadDia = computed(() => this.auth.can(PERMISSIONS.diaUpload));
  /** Every staff member can read the site visit reports; PDF, send back and delete stay with the office. */
  readonly canSeeSiteVisits = computed(() => this.auth.isStaff() || this.auth.isAdmin());

  /**
   * Same for the BOQ screens. Hiding the link is a courtesy — the route guard
   * and every endpoint check the grant themselves.
   *
   * Either grant opens them: an approver has to reach a quotation to decide on
   * it, and gating the only link on the BUILD permission left an approve-only
   * account with a portal that led nowhere near the thing it was granted for.
   */
  readonly canSeeBoq = computed(
    () => this.auth.can(PERMISSIONS.boqManage) || this.auth.can(PERMISSIONS.boqApprove),
  );

  /**
   * Building specifically, which is what the storage calculator belongs to —
   * sizing an array is part of quoting for it, not part of deciding on one.
   */
  readonly canBuildBoq = computed(() => this.auth.can(PERMISSIONS.boqManage));

  /** And for the stock inventory. Without this the permission was grantable but
   *  invisible: nothing in the staff portal led to the screens it unlocks. */
  readonly canManageCameras = computed(() => this.auth.can(PERMISSIONS.cameraManage));

  /** The Non-MOI & Villa panel: the MOI quotation grants open it, and so does its own grant on its own. */
  readonly canSeeProjectQuotes = computed(() => this.canSeeBoq() || this.auth.can(PERMISSIONS.projectBoqManage));
  /** The Non-MOI & Villa inventory: camera.manage opens it, and so does its own grant on its own. */
  readonly canManageProjectInventory = computed(
    () => this.canManageCameras() || this.auth.can(PERMISSIONS.projectInventoryManage),
  );

  /** Same shape as canManageCameras — vip.manage was grantable to a staff
   *  account with no staff-portal link leading to it. */
  readonly canManageVip = computed(() => this.auth.can(PERMISSIONS.vipManage));

  /** Same shape as canSeeBoq, for the drawings module — either grant reaches
   *  it, since an approver has to open a drawing to decide on it too. */
  readonly canSeeDrawings = computed(
    () => this.auth.can(PERMISSIONS.drawingManage) || this.auth.can(PERMISSIONS.drawingApprove),
  );

  /** Drives the nav subtitle only — the Maintenance link itself has no
   *  permission guard, since every staff account can log and track its own
   *  tickets the same as a client can. */
  readonly canManageMaintenance = computed(() => this.auth.can(PERMISSIONS.maintenanceManage));

  /** The Non-MOI Jobs link: its own grant now, which maintenance.manage implies. */
  readonly canIssueJobs = computed(() => this.auth.can(PERMISSIONS.nonMoiJobManage));
  readonly canMoiJobs = computed(() => this.auth.can(PERMISSIONS.moiJobManage));
  readonly canAccounts = computed(() => this.auth.can(PERMISSIONS.accountsManage));
  readonly canAdministrator = computed(() => this.auth.can(PERMISSIONS.proformaManage));

  /** The Company mail link — read-only for staff. */
  readonly canReadMail = computed(() => !!this.auth.currentUser()?.mailboxKeys?.length);
  /** One mailbox: the link reads "My email". */
  readonly ownMailOnly = computed(() => this.auth.currentUser()?.mailboxKeys?.length === 1);
}
