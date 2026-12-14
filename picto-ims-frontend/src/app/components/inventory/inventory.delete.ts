import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-inventory-delete-dialog',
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
        Archive Item{{ data.isBulk ? 's' : '' }}
      </h2>
      
      <div class="content">
        <div class="warning-message">
          <p *ngIf="!data.isBulk">Are you sure you want to archive this item?</p>
          <p *ngIf="data.isBulk" class="bulk-warning">
            <strong>Warning:</strong> You are about to archive <strong>{{ data.items.length }}</strong> items. 
            This action will move them to the archive.
          </p>
        </div>

        <div *ngIf="!data.isBulk" class="item-details">
          <div class="item-info">
            <strong>{{ data?.items[0]?.itemName }}</strong>
            <div class="item-meta">
              <span class="item-id">ID: {{ data?.items[0]?.itemId }}</span>
              <span class="item-serial" *ngIf="data?.items[0]?.serialNumber">
                Serial: {{ data?.items[0]?.serialNumber }}
              </span>
            </div>
          </div>
        </div>

        <div *ngIf="data.isBulk" class="bulk-items">
          <div class="bulk-summary">
            <strong>Selected items</strong>
          </div>
          <div class="items-list">
            <div *ngFor="let item of data.items; let i = index" class="bulk-item">
              <span class="item-number">{{ i + 1 }}.</span>
              <span class="item-name">{{ item.itemName }}</span>
              <span class="item-id">(ID: {{ item.itemId }})</span>
            </div>
          </div>
        </div>

        <div class="user-info">
          <span class="user-text">
            Action will be recorded as: <strong>{{ currentUser?.username || 'Unknown User' }}</strong>
          </span>
        </div>
      </div>
      
      <div class="dialog-actions">
        <button mat-stroked-button (click)="close(false)" class="cancel-btn">
          Cancel
        </button>
        <button mat-flat-button color="warn" (click)="close(true)" class="delete-btn">
          {{ data.isBulk ? 'Archive selected items' : 'Archive item' }}
        </button>
      </div>
    </div>
  `
})
export class InventoryDeleteDialogComponent {
  private dialogRef = inject(MatDialogRef<InventoryDeleteDialogComponent>);
  public data: any = inject(MAT_DIALOG_DATA);
  private authService = inject(AuthService);

  currentUser = this.authService.getCurrentUser();

  close(result: boolean): void { 
    this.dialogRef.close(result); 
  }
}