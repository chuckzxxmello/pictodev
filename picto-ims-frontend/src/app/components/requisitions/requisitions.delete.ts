import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RequisitionForm } from '../../services/requisitions.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-requisition-delete-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="delete-dialog">
      <h2 mat-dialog-title class="dialog-title">Archive Requisition</h2>

      <div class="content">
        <ng-container *ngIf="!data.isBulk; else bulkTpl">
          <p>Are you sure you want to archive this requisition?</p>
          <div class="item-details">
            <div><strong>RS Number:</strong> {{ data.items[0].rsNumber || 'N/A' }}</div>
            <div><strong>Requester:</strong> {{ data.items[0].requesterName }}</div>
            <div><strong>Purpose:</strong> {{ data.items[0].purpose }}</div>
            <div><strong>Department:</strong> {{ data.items[0].department }}</div>
          </div>
        </ng-container>

        <ng-template #bulkTpl>
          <p style="color:red; font-weight:bold;">
            Warning: You are about to archive {{ data.items.length }} requisitions. This action moves them from the active list.
          </p>
        </ng-template>

        <div class="user-info">
          <span class="user-text">
            Action will be recorded as: <strong>{{ currentUser?.username || 'Unknown User' }}</strong>
          </span>
        </div>
      </div>

      <div class="dialog-actions">
        <button mat-stroked-button (click)="close(false)">Cancel</button>
        <button mat-flat-button color="warn" (click)="close(true)">Archive</button>
      </div>
    </div>
  `
})
export class RequisitionDeleteDialogComponent {
  private dialogRef = inject(MatDialogRef<RequisitionDeleteDialogComponent>);
  public data: { items: RequisitionForm[]; isBulk: boolean } = inject(MAT_DIALOG_DATA);
  private authService = inject(AuthService);
  currentUser = this.authService.getCurrentUser();

  close(result: boolean): void {
    this.dialogRef.close(result);
  }
}
