import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-user-delete-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="delete-dialog">
      <h2 mat-dialog-title class="dialog-title">
        Delete User{{ data.isBulk ? 's' : '' }}
      </h2>
      
      <div class="content">
        <p *ngIf="!data.isBulk">Are you sure you want to delete this user?</p>
        <p *ngIf="data.isBulk" class="bulk-warning">
          <strong>Warning:</strong> You are about to delete {{ data.users.length }} user{{ data.users.length > 1 ? 's' : '' }}. This action cannot be undone!
        </p>

        <div *ngIf="!data.isBulk" class="user-details">
          <div class="user-info">
            <strong>{{ data?.users[0]?.fullName }}</strong>
            <span class="user-username">@{{ data?.users[0]?.username }}</span>
            <span class="user-email">{{ data?.users[0]?.email }}</span>
            <span class="user-role">
              
              {{ data?.users[0]?.role }}
            </span>
          </div>
        </div>

        <div *ngIf="data.isBulk" class="bulk-details">
          <div class="bulk-summary">
            <h4>Users to be deleted:</h4>
            <div class="user-list">
              <div *ngFor="let user of data.users" class="user-item">
                <span class="user-name">{{ user.fullName }}</span>
                <span class="user-info-small">(@{{ user.username }}) - {{ user.role }}</span>
              </div>
            </div>
          </div>
        </div>

        <p class="warning-text">
          This will permanently remove the user{{ data.isBulk ? 's' : '' }} from the system.
        </p>
      </div>
      
      <div class="dialog-actions">
        <button mat-stroked-button (click)="close(false)" class="cancel-btn">
          Cancel
        </button>
        <button mat-flat-button color="warn" (click)="close(true)" class="delete-btn">
          Delete User{{ data.isBulk ? 's' : '' }}
        </button>
      </div>
    </div>
  `
})
export class UserDeleteDialogComponent {
  private dialogRef = inject(MatDialogRef<UserDeleteDialogComponent>);
  public data: any = inject(MAT_DIALOG_DATA);

  getRoleIcon(role: string): string {
    switch (role) {
      case 'Admin': return 'admin_panel_settings';
      case 'Manager': return 'manage_accounts';
      case 'User': return 'person';
      case 'Viewer': return 'visibility';
      default: return 'person';
    }
  }

  close(result: boolean): void { 
    this.dialogRef.close(result); 
  }
}