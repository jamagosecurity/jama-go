import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import {
  adminGuard,
  superAdminGuard,
  anyPermissionGuard,
  clientGuard,
  guestGuard,
  permissionGuard,
  staffGuard,
  technicianGuard,
} from './guards/admin.guard';
import { createCameraRoutes } from './pages/admin/cameras/cameras.routes';
import { createVipRoutes } from './pages/admin/vip/vip.routes';
import { createBoqRoutes } from './pages/staff/boq/boq.routes';
import { createDrawingRoutes } from './pages/staff/drawings/drawing.routes';
import { createMaintenanceRoutes } from './pages/staff/maintenance/maintenance.routes';
import { createNonMoiRoutes } from './pages/staff/maintenance/non-moi/non-moi.routes';
import { createNonMoiJobRoutes } from './pages/staff/non-moi-jobs/non-moi-jobs.routes';
import { NON_MOI_JOBS_BASE_PATH } from './pages/staff/non-moi-jobs/non-moi-jobs-base-path';
import { createMoiJobRoutes } from './pages/staff/moi-jobs/moi-jobs.routes';
import { createMoiServiceRoutes } from './pages/staff/moi-services/moi-services.routes';
import { PERMISSIONS } from './models/auth.model';
import { MARKETING_ROUTES } from './pages/marketing/marketing.routes';

/**
 * Only the home page is imported eagerly. Everything else is lazy.
 *
 * These were all static imports, which put the entire admin panel — layout,
 * staff editor, contacts, the Material dialogs and tables they pull in — into
 * the initial bundle of the public marketing site. A visitor reading the home
 * page was downloading the staff management screens: 582 kB of JavaScript for
 * a page that needs a fraction of it.
 */
export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Jama Go Security — Protecting What Matters Most' },
  ...MARKETING_ROUTES,
  {
    path: 'contact',
    title: 'Contact Jama Go Security — CCTV in Qatar',
    loadComponent: () =>
      import('./components/contact/contact.component').then((m) => m.ContactComponent),
  },
  // Public, no sign-in — and read-only. Prices are set in the admin panel; this
  // page only lists what is in stock and what it costs.
  {
    path: 'cameras',
    title: 'Camera Catalogue — Jama Go',
    loadComponent: () =>
      import('./pages/public/camera-catalogue.component').then((m) => m.CameraCatalogueComponent),
  },
  // The quotation panel. Public like the inventory it prices from.
  {
    path: 'quotations',
    children: [
      {
        path: 'new',
        title: 'New Quotation — Jama Go',
        loadComponent: () =>
          import('./pages/quotations/quotation-editor.component').then(
            (m) => m.QuotationEditorComponent,
          ),
      },
      {
        path: ':id',
        title: 'Quotation — Jama Go',
        loadComponent: () =>
          import('./pages/quotations/quotation-editor.component').then(
            (m) => m.QuotationEditorComponent,
          ),
      },
      {
        path: '',
        title: 'Quotations — Jama Go',
        loadComponent: () =>
          import('./pages/quotations/quotation-list.component').then(
            (m) => m.QuotationListComponent,
          ),
      },
    ],
  },
  {
    path: 'sifeddine',
    title: 'Sifeddine Taghelabet — MOI Project Manager | Jama Go Security Qatar',
    loadComponent: () =>
      import('./pages/sifeddine/sifeddine-landing.component').then((m) => m.SifeddineLandingComponent),
  },
  {
    path: 'mohammad-abdel-hakeem',
    title: 'Mohammad Abdel Hakeem — General Manager & CEO | Jama Go Security Qatar',
    loadComponent: () => import('./pages/gm/gm-profile.component').then((m) => m.GmProfileComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Client Registration — Jama Go',
    loadComponent: () =>
      import('./pages/client/register/client-register.component').then(
        (m) => m.ClientRegisterComponent,
      ),
  },
  {
    path: 'admin',
    children: [
      {
        path: 'forgot-password',
        title: 'Forgot password — Jama Go',
        loadComponent: () =>
          import('./pages/admin/password-reset/forgot-password.component').then((m) => m.ForgotPasswordComponent),
      },
      {
        path: 'reset-password',
        title: 'Set a new password — Jama Go',
        loadComponent: () =>
          import('./pages/admin/password-reset/reset-password.component').then((m) => m.ResetPasswordComponent),
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        title: 'Secure Login — Jama Go Security',
        loadComponent: () =>
          import('./pages/admin/login/admin-login.component').then((m) => m.AdminLoginComponent),
      },
      {
        path: '',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/admin/layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'staff' },
          {
            path: 'dashboard',
            canActivate: [superAdminGuard],
            title: 'Dashboard — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
          },
          {
            path: 'dia',
            loadChildren: () =>
              import('./pages/admin/dia/dia.routes').then((module) => module.DIA_ROUTES),
          },
          {
            path: 'staff/new',
            title: 'Add Staff — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/staff-editor/staff-editor.component').then(
                (m) => m.StaffEditorComponent,
              ),
          },
          {
            path: 'staff/:id/edit',
            title: 'Edit Staff — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/staff-editor/staff-editor.component').then(
                (m) => m.StaffEditorComponent,
              ),
          },
          {
            path: 'staff',
            title: 'Manage Staff — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/staff/admin-staff.component').then((m) => m.AdminStaffComponent),
          },
          {
            path: 'storage/calculator',
            canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove)],
            title: 'Storage Calculator — Jama Go Admin',
            loadComponent: () =>
              import('./pages/staff/storage/storage-calculator.component').then(
                (m) => m.StorageCalculatorComponent,
              ),
          },
          {
            path: 'storage',
            title: 'CCTV Storage Sizing — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/storage/storage-plan.component').then(
                (m) => m.StoragePlanComponent,
              ),
          },
          {
            // The same quotation screens staff use, mounted for admins too.
            // An administrator implicitly holds boq.manage, so the guard here is
            // about the shape of the tree rather than about keeping anyone out.
            //
            // The calculator sits at a different path in each portal — /staff/storage
            // for staff, /admin/storage/calculator for admins, whose /admin/storage
            // is the sizing reference page — so it is passed in rather than derived.
            path: 'boq',
            canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove)],
            children: createBoqRoutes('/admin/boq', '/admin/storage/calculator'),
          },
          {
            // The Non-MOI & Villa quotation panel — see the staff mount.
            path: 'project-quotes',
            canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove)],
            children: createBoqRoutes('/admin/project-quotes', '/admin/storage/calculator', true),
          },
          {
            // The contract register, the same screen staff see.
            path: 'contracts',
            title: 'Contracts — Jama Go Admin',
            data: { boqBase: '/admin/boq' },
            loadComponent: () =>
              import('./pages/staff/contracts/contracts.component').then((m) => m.ContractsComponent),
          },
          {
            // CAD drawings, on the same terms as quotations: either grant opens
            // the tree, the components decide what each account may do inside
            // it. A standalone module — not nested under boq, and no relation
            // to quotations at all.
            path: 'drawings',
            canActivate: [anyPermissionGuard(PERMISSIONS.drawingManage, PERMISSIONS.drawingApprove)],
            children: createDrawingRoutes('/admin/drawings'),
          },
          {
            path: 'cameras',
            canActivate: [permissionGuard(PERMISSIONS.cameraManage)],
            children: createCameraRoutes('/admin/cameras'),
          },
          {
            path: 'project-inventory',
            canActivate: [permissionGuard(PERMISSIONS.cameraManage)],
            children: createCameraRoutes('/admin/project-inventory', 'Projects'),
          },
          {
            path: 'client-registrations',
            title: 'Client Registrations — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/client-registrations/client-registrations.component').then(
                (m) => m.ClientRegistrationsComponent,
              ),
          },
          {
            path: 'profile',
            title: 'My profile — Jama Go',
            loadComponent: () =>
              import('./components/profile-dialog/profile-dialog.component').then((m) => m.ProfileDialogComponent),
          },
          {
            path: 'mail',
            canActivate: [permissionGuard(PERMISSIONS.mailRead)],
            title: 'Company Mail — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/mail/admin-mail.component').then((m) => m.AdminMailComponent),
          },
          {
            path: 'contacts',
            title: 'Contact Submissions — Jama Go Admin',
            loadComponent: () =>
              import('./pages/admin/contacts/admin-contacts.component').then(
                (m) => m.AdminContactsComponent,
              ),
          },
          {
            // The same VIP screens staff hold vip.manage can reach too, mounted
            // for admins here — see the /staff/vip mount for why this is a
            // factory rather than inline routes.
            path: 'vip',
            canActivate: [permissionGuard(PERMISSIONS.vipManage)],
            children: createVipRoutes('/admin/vip'),
          },
          {
            // Maintenance tickets — unlike the modules above, this one has no
            // permission gate on the path itself: any signed-in account, staff
            // or client, may log a ticket and see their own. maintenance.manage
            // is checked inside the screens for the company-wide queue, assign,
            // resolve, cancel and edit actions.
            path: 'maintenance',
            children: createMaintenanceRoutes('/admin/maintenance'),
          },
          {
            // The Non-MOI price list every maintenance checklist is built
            // from — the counterpart of the stock inventory quotations read.
            path: 'non-moi',
            canActivate: [permissionGuard(PERMISSIONS.nonMoiJobManage)],
            children: createNonMoiRoutes('/admin/non-moi'),
          },
          {
            // Jobs admin issues to a technician — the Non-MOI counterpart of an
            // activated DIA record.
            path: 'non-moi-jobs',
            canActivate: [permissionGuard(PERMISSIONS.nonMoiJobManage)],
            children: createNonMoiJobRoutes('/admin/non-moi-jobs'),
          },
          {
            // MOI jobs: the same flow as Non-MOI (issue, technician completes, invoice, client answer, payments),
            // with its own MOI services price list. Separate from the MOI stock inventory.
            path: 'moi-jobs',
            canActivate: [permissionGuard(PERMISSIONS.moiJobManage)],
            children: createMoiJobRoutes('/admin/moi-jobs'),
          },
          {
            path: 'moi-services',
            canActivate: [permissionGuard(PERMISSIONS.moiJobManage)],
            children: createMoiServiceRoutes('/admin/moi-services'),
          },
          {
            // One Collections page for MOI and Non-MOI money.
            path: 'collections',
            canActivate: [anyPermissionGuard(PERMISSIONS.nonMoiJobManage, PERMISSIONS.moiJobManage)],
            title: 'Collections — Jama Go',
            providers: [{ provide: NON_MOI_JOBS_BASE_PATH, useValue: '/admin/non-moi-jobs' }],
            loadComponent: () =>
              import('./pages/staff/non-moi-jobs/non-moi-collections.component').then((m) => m.NonMoiCollectionsComponent),
          },
          {
            // Uber bills: approve and pay back (an administrator can open it too).
            path: 'uber-claims',
            canActivate: [permissionGuard(PERMISSIONS.accountsManage)],
            title: 'Uber bills — Jama Go',
            loadComponent: () =>
              import('./pages/staff/accounts/uber-claims.component').then((m) => m.UberClaimsComponent),
          },
          {
            // The EyeOnTask archive: the old system's invoices and quotations, read-only.
            path: 'eyeontask-archive',
            canActivate: [anyPermissionGuard(PERMISSIONS.proformaManage, PERMISSIONS.accountsManage, PERMISSIONS.boqViewAll)],
            title: 'EyeOnTask archive — Jama Go',
            loadComponent: () =>
              import('./pages/staff/archive/archive-list.component').then((m) => m.ArchiveListComponent),
          },
          {
            path: 'eyeontask-archive/invoices/:id',
            canActivate: [anyPermissionGuard(PERMISSIONS.proformaManage, PERMISSIONS.accountsManage, PERMISSIONS.boqViewAll)],
            title: 'EyeOnTask invoice — Jama Go',
            data: { kind: 'invoice' },
            loadComponent: () =>
              import('./pages/staff/archive/archive-document.component').then((m) => m.ArchiveDocumentComponent),
          },
          {
            path: 'eyeontask-archive/quotations/:id',
            canActivate: [anyPermissionGuard(PERMISSIONS.proformaManage, PERMISSIONS.accountsManage, PERMISSIONS.boqViewAll)],
            title: 'EyeOnTask quotation — Jama Go',
            data: { kind: 'quotation' },
            loadComponent: () =>
              import('./pages/staff/archive/archive-document.component').then((m) => m.ArchiveDocumentComponent),
          },
          {
            // Every quotation in any status, and its proforma invoice.
            path: 'all-quotations',
            canActivate: [permissionGuard(PERMISSIONS.proformaManage)],
            title: 'Proforma Invoice — Jama Go',
            loadComponent: () =>
              import('./pages/staff/administrator/all-quotations.component').then((m) => m.AllQuotationsComponent),
          },
          {
            // One quotation opened as its proforma invoice.
            path: 'all-quotations/:id',
            canActivate: [permissionGuard(PERMISSIONS.proformaManage)],
            title: 'Proforma Invoice — Jama Go',
            loadComponent: () =>
              import('./pages/staff/administrator/proforma-sheet.component').then((m) => m.ProformaSheetComponent),
          },
          {
            // The accountant's cash handover (an administrator can open it too).
            path: 'cash-handover',
            canActivate: [permissionGuard(PERMISSIONS.accountsManage)],
            title: 'Cash handover — Jama Go',
            loadComponent: () =>
              import('./pages/staff/accounts/cash-handover.component').then((m) => m.CashHandoverComponent),
          },
        ],
      },
    ],
  },
  {
    path: 'client',
    canActivate: [clientGuard],
    title: 'My Project — Jama Go',
    loadComponent: () =>
      import('./pages/client/client-portal.component').then((m) => m.ClientPortalComponent),
  },
  {
    // The client's own page for a bill, reached from the link in their email or WhatsApp message. No sign-in: the secret
    // token in the link is the key. Deliberately outside every layout and guard.
    path: 'bill/:token',
    title: 'Your bill — Jama Go Security Equipment',
    loadComponent: () => import('./pages/client-bill/client-bill.component').then((m) => m.ClientBillComponent),
  },
  {
    // The client's page for an MOI bill — same page, MOI jobs behind it.
    path: 'moi-bill/:token',
    title: 'Your bill — Jama Go Security Equipment',
    loadComponent: () => import('./pages/client-moi-bill/client-moi-bill.component').then((m) => m.ClientMoiBillComponent),
  },
  {
    path: 'technician',
    canActivate: [technicianGuard],
    loadChildren: () =>
      import('./pages/technician/technician.routes').then((module) => module.TECHNICIAN_ROUTES),
  },
  {
    path: 'staff',
    canActivate: [staffGuard],
    loadChildren: () => import('./pages/staff/staff.routes').then((module) => module.STAFF_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
