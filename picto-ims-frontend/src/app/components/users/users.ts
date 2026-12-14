import { TablePager, TablePaging } from '../tables/table-pager';
import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button'; 
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { Subscription, firstValueFrom } from 'rxjs';
import { SidebarComponent } from '../../sidebar/sidebar.components';
import { UserService, UserData, CreateUserRequest, UpdateUserRequest } from '../../services/users.service';

import { UserAddDialogComponent } from './users.add';
import { UserEditDialogComponent } from './users.edit';
import { UserDeleteDialogComponent } from './users.delete';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    TablePager,
    CommonModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTableModule,
    MatCheckboxModule,
    MatSelectModule,
    MatTooltipModule,
    FormsModule,
    SidebarComponent
  ],
  template: `
  <div class="layout">
    <app-sidebar />

    <div class="content">
      <header class="top-header">
        <div class="header-left">
          <h1>User Management</h1>
          <p>Accounts and access levels</p>
        </div>
        <div class="header-right">
          <img src="assets/images/header-right.png" alt="Provincial Government of Cavite" class="header-img">
        </div>
      </header>

      <div class="content-area">
          <div class="table-section">

          <!-- Table Controls -->
          <div class="table-controls">
            <div class="controls-left">
              @if (getSelectedCount()) { <span class="pictoselected">{{ getSelectedCount() }} selected</span> }
              <button mat-stroked-button color="primary" class="add-btn" (click)="openAddDialog()">+ Add user</button>
              <button mat-stroked-button class="edit-btn"
                      [disabled]="getSelectedCount() !== 1"
                      (click)="openEditDialog(getSelectedUser()!)">
                Edit
              </button>
              <button mat-stroked-button
                      [disabled]="getSelectedCount() === 0"
                      (click)="openDeleteDialog(getSelectedUsers())"
                      color="warn">
                {{ getSelectedCount() === dataSource().length && dataSource().length > 1 ? 'Delete All' : 'Delete' }}
                {{ getSelectedCount() > 1 ? '(' + getSelectedCount() + ')' : '' }}
              </button>
              <!--
              <button mat-stroked-button class="export-btn" (click)="exportCSV()">
                Export
              </button>
-->
            </div>
            <div class="controls-right">
              <app-table-pager [paging]="paging" [total]="dataSource().length" />
              <label class="pictofilter"><span class="pictosr">Search users</span><input type="search" (input)="onSearch($event)" placeholder="Search users" title="Name, username, email"></label>
            </div>
          </div>

          <!-- Table -->
          <div class="table-container">
            <table mat-table [dataSource]="paging.slice(dataSource())" class="data-table">

              <!-- Select Column -->
              <ng-container matColumnDef="select">
                <th mat-header-cell *matHeaderCellDef>
                  <mat-checkbox aria-label="Select all rows on this page" [checked]="isAllSelected()"
                                [indeterminate]="isIndeterminate()"
                                (change)="toggleAllSelection()">
                  </mat-checkbox>
                </th>
                <td mat-cell *matCellDef="let row">
                  <mat-checkbox (click)="$event.stopPropagation()" aria-label="Select user" [(ngModel)]="row.selected"></mat-checkbox>
                </td>
              </ng-container>

              <!-- User Columns -->
              <ng-container matColumnDef="userId">
                <th mat-header-cell *matHeaderCellDef>ID</th>
                <td mat-cell *matCellDef="let element">{{ element.userId }}</td>
              </ng-container>

              <ng-container matColumnDef="username">
                <th mat-header-cell *matHeaderCellDef>Username</th>
                <td mat-cell *matCellDef="let element">
                  <div class="user-cell">
                    <span class="username">{{ element.username }}</span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="fullName">
                <th mat-header-cell *matHeaderCellDef>Full Name</th>
                <td mat-cell *matCellDef="let element">{{ element.fullName }}</td>
              </ng-container>

              <ng-container matColumnDef="email">
                <th mat-header-cell *matHeaderCellDef>Email</th>
                <td mat-cell *matCellDef="let element">
                  <span class="email">{{ element.email || '-' }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="phone">
                <th mat-header-cell *matHeaderCellDef>Phone</th>
                <td mat-cell *matCellDef="let element">{{ element.phone || '-' }}</td>
              </ng-container>

              <ng-container matColumnDef="role">
                <th mat-header-cell *matHeaderCellDef>Role</th>
                <td mat-cell *matCellDef="let element">
                  <span class="role-badge"
                        [class]="getRoleClass(element.role)">
                    {{ element.role }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="dateCreated">
                <th mat-header-cell *matHeaderCellDef>Date Created</th>
                <td mat-cell *matCellDef="let element">
                  {{ element.dateCreated | date:'mediumDate' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let element">
                  <button mat-button (click)="$event.stopPropagation(); openEditDialog(element)" matTooltip="Edit User">
                    Edit
                  </button>
                  <button mat-button (click)="$event.stopPropagation(); openDeleteDialog([element])" matTooltip="Delete User" color="warn">
                    Delete
                  </button>
                </td>
              </ng-container>

              <!-- Table Rows -->
              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns;" 
                  [class.selected-row]="row.selected"
                  (click)="toggleRowSelection(row)"></tr>

            </table>

            <div *ngIf="dataSource().length === 0" class="empty-state">
              
              <h3>No Users Found</h3>
              <p>Get started by adding your first user.</p>
              <button mat-raised-button class="add-btn" (click)="openAddDialog()">
                Add New User
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
`
})

export class Users implements OnInit, OnDestroy {
  readonly paging = new TablePaging();
  private userService = inject(UserService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private router = inject(Router);
  dataSource = signal<UserData[]>([]);
  originalDataSource: UserData[] = [];
  displayedColumns = ['select', 'username', 'fullName', 'email', 'phone', 'role', 'dateCreated', 'actions'];
  private subscriptions = new Subscription();

  async ngOnInit() {
    await this.loadUsers();
  }

  ngOnDestroy() { 
    this.subscriptions.unsubscribe(); 
  }

  private async loadUsers() {
    try {
      const users = await firstValueFrom(this.userService.getAllUsers());
      this.dataSource.set([...users]);
      this.originalDataSource = [...users];
    } catch (error) {
      console.error('Error loading users:', error);
      this.snack.open('Error loading users', 'OK', { duration: 3000 });
    }
  }

  /** --- Search --- */
  onSearch(event: Event) {
    this.paging.reset();
    const target = event.target as HTMLInputElement;
    const val = target.value.toLowerCase();
    if (!val) { 
      this.dataSource.set([...this.originalDataSource]); 
      return; 
    }
    this.dataSource.set(this.originalDataSource.filter(user => 
      user.fullName.toLowerCase().includes(val) || 
      user.username.toLowerCase().includes(val) ||
      (user.email && user.email.toLowerCase().includes(val))
    ));
  }

  /** --- Role Utilities --- */
  getRoleClass(role: string): string {
    return role.toLowerCase();
  }

  getRoleIcon(role: string): string {
    switch (role) {
      case 'Admin': return 'admin_panel_settings';
      case 'Manager': return 'manage_accounts';
      case 'User': return 'person';
      case 'Viewer': return 'visibility';
      default: return 'person';
    }
  }

  /** --- Add Dialog --- */
  openAddDialog() {
    const dialogRef = this.dialog.open(UserAddDialogComponent, {
      width: '600px',
      disableClose: true
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.addNewUser(result);
      }
    });
  }

  private addNewUser(userData: CreateUserRequest) {
    if (!userData.username?.trim()) {
      this.snack.open('Username is required', 'OK', { duration: 3000 });
      return;
    }

    if (!userData.fullName?.trim()) {
      this.snack.open('Full name is required', 'OK', { duration: 3000 });
      return;
    }

    this.userService.createUser(userData).subscribe({
      next: (createdUser) => {
        this.dataSource.set([createdUser, ...this.dataSource()]);
        this.originalDataSource.unshift(createdUser);
        this.snack.open('User added successfully', 'OK', { duration: 2000 });
      },
      error: (err) => {
        console.error('Error adding user:', err);
        this.snack.open(err.message || 'Failed to add user', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Edit Dialog --- */
  openEditDialog(user: UserData) {
    const dialogRef = this.dialog.open(UserEditDialogComponent, {
      width: '600px',
      disableClose: true,
      data: { user }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.updateUser(user.userId, result);
      }
    });
  }

  private updateUser(userId: string, updatedData: UpdateUserRequest) {
    if (!updatedData?.username?.trim()) {
      this.snack.open('Username is required', 'OK', { duration: 3000 });
      return;
    }

    this.userService.updateUser(userId, updatedData).subscribe({
      next: (updatedUser) => {
        this.dataSource.set(
          this.dataSource().map(u => u.userId === userId ? { ...updatedUser, selected: u.selected } : u)
        );

        this.originalDataSource = this.originalDataSource.map(u =>
          u.userId === userId ? { ...updatedUser, selected: u.selected } : u
        );

        this.snack.open('User updated successfully', 'OK', { duration: 2000 });
      },
      error: (err) => {
        console.error('Error updating user:', err);
        this.snack.open(err.message || 'Failed to update user', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Delete Dialog --- */
  openDeleteDialog(users: UserData[] | null) {
    if (!users || !users.length) return;

    const isBulk = users.length > 1;

    const dialogRef = this.dialog.open(UserDeleteDialogComponent, {
      width: '500px',
      data: { users, isBulk }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (isBulk) {
          this.deleteSelected();
        } else {
          this.deleteUser(users[0].userId);
        }
      }
    });
  }

  private deleteUser(userId: string) {
    if (!userId) {
      this.snack.open('Invalid user ID', 'OK', { duration: 3000 });
      return;
    }

    this.userService.deleteUser(userId).subscribe({
      next: () => {
        this.dataSource.set(this.dataSource().filter(u => u.userId !== userId));
        this.originalDataSource = this.originalDataSource.filter(u => u.userId !== userId);
        this.snack.open('User deleted successfully', 'OK', { duration: 2000 });
      },
      error: err => {
        console.error('Error deleting user:', err);
        this.snack.open(err.message || 'Failed to delete user. Please try again.', 'OK', { duration: 3000 });
      }
    });
  }

  private deleteSelected() {
    const selected = this.dataSource().filter(u => u.selected);
    if (!selected.length) {
      this.snack.open('No users selected for deletion', 'OK', { duration: 3000 });
      return;
    }

    const ids = selected.map(u => u.userId);

    this.userService.deleteUsersBulk(ids).subscribe({
      next: () => {
        this.dataSource.set(this.dataSource().filter(u => !u.selected));
        this.originalDataSource = this.originalDataSource.filter(u => !ids.includes(u.userId));
        this.snack.open(`${ids.length} user(s) deleted successfully`, 'OK', { duration: 2000 });
      },
      error: err => {
        console.error('Error deleting selected users:', err);
        this.snack.open(err.message || 'Failed to delete selected users. Please try again.', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Selection Methods --- */
  isAllSelected(): boolean { return this.paging.allSelected(this.dataSource()); }
  isIndeterminate(): boolean { return this.paging.isIndeterminate(this.dataSource()); }
  toggleAllSelection(): void { this.dataSource.update(rows => this.paging.toggleSelection(rows)); }

  toggleRowSelection(user: UserData): void {
    user.selected = !user.selected;
  }
  
  getSelectedCount(): number { 
    return this.dataSource().filter(u => u.selected).length; 
  }
  
  getSelectedUsers(): UserData[] {
  return this.dataSource().filter(u => u.selected);
  }
  getSelectedUser(): UserData | null {
    const selected = this.getSelectedUsers();
    return selected.length === 1 ? selected[0] : null;
  }

  /** --- Export CSV --- */
  exportCSV() {
  const users = this.dataSource(); 
  if (!users.length) { 
    this.snack.open('No data to export', 'OK', { duration: 2000 }); 
    return; 
  }

  const headers = ['ID','Username','Full Name','Email','Phone','Role','Date Created'];
  const csvContent = [
    headers.join(','), 
    ...users.map(u => [
      u.userId,
      u.username,
      u.fullName,
      u.email || '',
      u.phone || '',
      u.role,
      u.dateCreated
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `users_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  this.snack.open('CSV exported successfully', 'OK', { duration: 2000 });
  }
}
