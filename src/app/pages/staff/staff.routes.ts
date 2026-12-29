import { createServiceJobRoutes, createSiteVisitRoutes } from './office.routes';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { anyPermissionGuard, permissionGuard } from '../../guards/admin.guard';
import { PERMISSIONS } from '../../models/auth.model';
import { AuthService } from '../../services/auth.service';
import { createCameraRoutes } from '../admin/cameras/cameras.routes';
import { createDiaRoutes } from '../admin/dia/dia.routes';
import { createVipRoutes } from '../admin/vip/vip.routes';
import { createBoqRoutes } from './boq/boq.routes';
import { createDrawingRoutes } from './drawings/drawing.routes';
import { createMaintenanceRoutes } from './maintenance/maintenance.routes';


/** Mail: only for someone with at least one company mailbox ticked on their profile. */
const mailGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !!auth.currentUser()?.mailboxKeys?.length || inject(Router).createUrlTree(['/staff']);
};

export const STAFF_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/staff-layout.component').then((m) => m.StaffLayoutComponent),
    children: [
      {
        path: 'profile',
        title: 'My profile — Jama Go',
        loadComponent: () =>
          import('../../components/profile-dialog/profile-dialog.component').then((m) => m.ProfileDialogComponent),
      },
      {
        path: '',
        pathMatch: 'full',
        title: 'Staff Dashboard — Jama Go',
        loadComponent: () =>
          import('./dashboard/staff-dashboard.component').then((m) => m.StaffDashboardComponent),
      },
      {
        path: 'profile',
        title: 'My Profile — Jama Go Staff',
        loadComponent: () =>
          import('./profile/staff-profile.component').then((m) => m.StaffProfileComponent),
      },
      {
        path: 'password',
        title: 'Change Password — Jama Go Staff',
        loadComponent: () =>
          import('./password/staff-change-password.component').then(
            (m) => m.StaffChangePasswordComponent,
          ),
      },
      {
        // Quotations, as staff call them. The route, API and entity keep the
        // "boq" name — renaming those would rewrite a document reference that
        // may already be circulating. Gated on boq.manage, so only staff an
        // admin has granted it ever see the screens.
        //
        // Mounted from the shared factory, the same way the stock inventory is:
        // admins mount the identical screens under /admin/boq.
        path: 'boq',
        canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove)],
        children: createBoqRoutes('/staff/boq', '/staff/storage'),
      },
      {
        // The Non-MOI & Villa quotation panel: the same screens, its own book
        // (JMP- numbers) and its own inventory below.
        path: 'project-quotes',
        canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove, PERMISSIONS.projectBoqManage)],
        children: createBoqRoutes('/staff/project-quotes', '/staff/storage', true),
      },
      createSiteVisitRoutes('Jama Go'),
      {
        // The contract register: every approved quotation and its contract — open to every office account, no
        // grant needed. Creating and editing still need the quotation grants (the page and the API both check).
        path: 'contracts',
        title: 'Contracts — Jama Go',
        data: { boqBase: '/staff/boq' },
        loadComponent: () => import('./contracts/contracts.component').then((m) => m.ContractsComponent),
      },
      {
        // CAD drawings — a standalone module, independent of quotations. Either
        // grant opens the tree; the components decide what each account may do.
        path: 'drawings',
        canActivate: [anyPermissionGuard(PERMISSIONS.drawingManage, PERMISSIONS.drawingApprove)],
        children: createDrawingRoutes('/staff/drawings'),
      },
      {
        // Sizes the array for a quotation, so it rides the same permission:
        // anyone who can build one can size its storage.
        path: 'storage',
        canActivate: [anyPermissionGuard(PERMISSIONS.boqManage, PERMISSIONS.boqApprove)],
        title: 'Storage Calculator — Jama Go Staff',
        loadComponent: () =>
          import('./storage/storage-calculator.component').then(
            (m) => m.StorageCalculatorComponent,
          ),
      },
      {
        // The stock inventory, mounted inside the staff shell. camera.manage is
        // grantable to a staff account, but the screens only existed under
        // /admin, which is behind adminGuard — so the grant showed a tick in the
        // permission editor and gave the holder nothing they could reach.
        path: 'cameras',
        canActivate: [permissionGuard(PERMISSIONS.cameraManage)],
        children: createCameraRoutes('/staff/cameras'),
      },
      {
        // The Non-MOI & Villa inventory — separate from the MOI stock above.
        path: 'project-inventory',
        canActivate: [anyPermissionGuard(PERMISSIONS.cameraManage, PERMISSIONS.projectInventoryManage)],
        children: createCameraRoutes('/staff/project-inventory', 'Projects'),
      },
      {
        // The admin DIA screens, mounted inside the staff shell. Gated on
        // dia.upload so only staff an admin granted it ever see them.
        path: 'dia',
        canActivate: [permissionGuard(PERMISSIONS.diaUpload)],
        children: createDiaRoutes('/staff/dia'),
      },
      {
        // The VIP client screens, mounted inside the staff shell on the same
        // terms as cameras above: vip.manage was grantable to a staff account,
        // but the screens only existed under /admin, which is behind
        // adminGuard — so the grant was a tick with nothing behind it.
        path: 'vip',
        canActivate: [permissionGuard(PERMISSIONS.vipManage)],
        children: createVipRoutes('/staff/vip'),
      },
      {
        // Maintenance tickets — open to every staff account, not just those
        // with maintenance.manage: anyone can log a callout and see their own,
        // the same as a client can from their portal. The queue, assigning,
        // resolving, cancelling and editing all still require the permission,
        // checked inside the screens and enforced again server-side.
        path: 'maintenance',
        children: createMaintenanceRoutes('/staff/maintenance'),
      },
      ...createServiceJobRoutes('staff'),
      {
        // Every staff member claims back the Uber rides they paid themselves.
        path: 'uber-bills',
        title: 'My Uber bills — Jama Go',
        loadComponent: () => import('./uber-bills/my-uber-bills.component').then((m) => m.MyUberBillsComponent),
      },
      {
        // The accountant approves Uber bills and pays them back.
        path: 'uber-claims',
        canActivate: [permissionGuard(PERMISSIONS.accountsManage)],
        title: 'Uber bills — Jama Go',
        loadComponent: () => import('./accounts/uber-claims.component').then((m) => m.UberClaimsComponent),
      },
      {
        // The office administrator: every quotation in any status, and its proforma invoice.
        path: 'all-quotations',
        canActivate: [permissionGuard(PERMISSIONS.proformaManage)],
        title: 'Proforma Invoice — Jama Go',
        loadComponent: () => import('./administrator/all-quotations.component').then((m) => m.AllQuotationsComponent),
      },
      {
        // One quotation opened as its proforma invoice.
        path: 'all-quotations/:id',
        canActivate: [permissionGuard(PERMISSIONS.proformaManage)],
        title: 'Proforma Invoice — Jama Go',
        loadComponent: () => import('./administrator/proforma-sheet.component').then((m) => m.ProformaSheetComponent),
      },
      {
        // The accountant: cash handed over at the end of the day, and the online transfers.
        path: 'cash-handover',
        canActivate: [permissionGuard(PERMISSIONS.accountsManage)],
        title: 'Cash handover — Jama Go',
        loadComponent: () => import('./accounts/cash-handover.component').then((m) => m.CashHandoverComponent),
      },
      {
        // The company mailboxes ticked on the person's profile.
        path: 'mail',
        canActivate: [mailGuard],
        title: 'Company Mail — Jama Go Staff',
        loadComponent: () =>
          import('../admin/mail/admin-mail.component').then((m) => m.AdminMailComponent),
      },
    ],
  },
];

export default STAFF_ROUTES;
