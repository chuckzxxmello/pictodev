import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.css']
})
export class SidebarComponent {

  private authService = inject(AuthService);

  currentUser = toSignal(this.authService.currentUser$);

  isExpanded = false; // collapsed by default

  menuLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: 'assets/icons/home.png' },
    { path: '/inventory', label: 'Inventory', icon: 'assets/icons/inventory.png' },
    { path: '/requisitions', label: 'Requisitions', icon: 'assets/icons/slip.png' },
    { path: '/archive', label: 'Archive', icon: 'assets/icons/archive.png' },
    { path: '/userprofile', label: 'Users', icon: 'assets/icons/user.png' },
    { path: '/audit', label: 'Role Audit', icon: 'assets/icons/form.png' }
  ];

  expandSidebar() {
    this.isExpanded = true;
  }

  collapseSidebar() {
    this.isExpanded = false;
  }

  logout(): void {
    this.authService.logout();
  }

  /** ✅ Role-based menu filtering */
  canShow(link: any): boolean {
    const user = this.currentUser();
    if (!user) return false;

    switch (user.role) {
      case 'Admin':
        return true; // show all
      case 'Manager':
        return link.path !== '/userprofile' && link.path !== '/audit';
      case 'User':
        return ['/dashboard', '/inventory', '/requisitions'].includes(link.path);
      default:
        return false;
    }
  }
}