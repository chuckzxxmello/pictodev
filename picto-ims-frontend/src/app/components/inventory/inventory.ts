import { TablePager, TablePaging, matchesTableSearch } from '../tables/table-pager';
import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User } from '../../models';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button'; 
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { Subscription,firstValueFrom } from 'rxjs';
import { SidebarComponent } from '../../sidebar/sidebar.components';
import { PictoInventory, InventoryService, CreatePictoInventoryRequest, UpdatePictoInventoryRequest } from '../../services/inventory.service';

import { InventoryAddDialogComponent } from './inventory.add';
import { InventoryEditDialogComponent } from './inventory.edit';
import { InventoryDeleteDialogComponent } from './inventory.delete';

@Component({
  selector: 'app-inventory',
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
    MatSlideToggleModule,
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
          <h1>Inventory</h1>
          <p>Stock records and availability</p>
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
              <button mat-stroked-button class="export-btn" (click)="exportCSV()">Export CSV</button>
              <ng-container *ngIf="isAdmin() || isManager()">
                <button mat-stroked-button class="add-btn" (click)="openAddDialog()">+ Add item</button>
                <button mat-stroked-button class="edit-btn"
                        [disabled]="getSelectedCount() !== 1"
                        (click)="openEditDialog(getSelectedItem()!)">Edit</button>
                <button mat-stroked-button class="delete-btn"
                        [disabled]="getSelectedCount() === 0"
                        (click)="openDeleteDialog(getSelectedItems())"
                        color="warn">
                  Archive
                </button>
              </ng-container>
            </div>

            <div class="controls-right">
              <app-table-pager [paging]="paging" [total]="dataSource().length" />
              <label class="pictofilter"><span class="pictosr">Search inventory</span><input type="search" (input)="onSearch($event)" placeholder="Search inventory" title="Item, serial, category or location"></label>
            </div>
          </div>

          <!-- Table -->
          <div class="table-container">
            <table mat-table [dataSource]="paging.slice(dataSource())" class="data-table">

              <ng-container matColumnDef="select">
                <th mat-header-cell *matHeaderCellDef>
                  <mat-checkbox aria-label="Select all rows on this page" [checked]="isAllSelected()"
                                [indeterminate]="isIndeterminate()"
                                (change)="toggleAllSelection()">
                  </mat-checkbox>
                </th>
                <td mat-cell *matCellDef="let row">
                  <mat-checkbox [(ngModel)]="row.selected"></mat-checkbox>
                </td>
              </ng-container>

              <ng-container matColumnDef="itemName">
                <th mat-header-cell *matHeaderCellDef>Name</th>
                <td mat-cell *matCellDef="let element">{{element.itemName}}</td>
              </ng-container>

              <ng-container matColumnDef="serialNumber">
                <th mat-header-cell *matHeaderCellDef>Serial Number</th>
                <td mat-cell *matCellDef="let element">{{element.serialNumber}}</td>
              </ng-container>

              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Description</th>
                <td mat-cell *matCellDef="let element">{{element.description}}</td>
              </ng-container>

              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Category</th>
                <td mat-cell *matCellDef="let element">{{element.category}}</td>
              </ng-container>

              <ng-container matColumnDef="quantity">
                <th mat-header-cell *matHeaderCellDef>Qty</th>
                <td mat-cell *matCellDef="let element" [class.low-stock]="element.quantity <= element.stockThreshold">
                  {{element.quantity}}
                  <span *ngIf="element.quantity <= element.stockThreshold" class="warning-icon"
                            matTooltip="Quantity is at or below stock threshold ({{element.stockThreshold}})">
                    !
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="unit">
                <th mat-header-cell *matHeaderCellDef>Unit</th>
                <td mat-cell *matCellDef="let element">{{element.unit}}</td>
              </ng-container>

              <ng-container matColumnDef="location">
                <th mat-header-cell *matHeaderCellDef>Location</th>
                <td mat-cell *matCellDef="let element">{{element.location}}</td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let element">
                  <span class="status-badge"
                        [class.available]="element.status==='Available'"
                        [class.unavailable]="element.status!=='Available'">
                    {{element.status}}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="dateAdded">
                <th mat-header-cell *matHeaderCellDef>Date Added</th>
                <td mat-cell *matCellDef="let element">{{element.dateAdded | date:'mediumDate'}}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns;" [class.selected-row]="row.selected"></tr>

            </table>
            @if (!dataSource().length) { <div class="no-data">No matching records.</div> }
          </div>
        </div>
      </div>
    </div>
  </div>
`
})

export class Inventory implements OnInit, OnDestroy {
  readonly paging = new TablePaging();
  private authService = inject(AuthService);
  private inventoryService = inject(InventoryService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private router = inject(Router);

  userRole: 'User' | 'Manager' | 'Admin' | '' = '';
  currentUser: User | null = null;
  dataSource = signal<PictoInventory[]>([]);
  originalDataSource: PictoInventory[] = [];
  displayedColumns = [
    'select',
    'serialNumber',
    'itemName',
    'description',
    'category',
    'quantity',
    'unit',
    'location',
    'status',
    'dateAdded'
  ];
  private subscriptions = new Subscription();



  async ngOnInit() {
    try {
      // Get current user info
      this.currentUser = this.authService.getCurrentUser();
      this.userRole = (this.currentUser?.role as 'User' | 'Manager' | 'Admin') || '';
      
      // Fetch inventory
      const inventory = await firstValueFrom(this.inventoryService.getAllInventory());
      this.dataSource.set([...inventory]);
      this.originalDataSource = [...inventory];

      console.log('Current user:', this.currentUser);
    } catch (error) {
      console.error('Error loading inventory:', error);
      this.snack.open('Error loading inventory', 'OK', { duration: 3000 });
    }
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  // Role helpers
  isUser(): boolean {
    return this.userRole === 'User';
  }
  isManager(): boolean {
    return this.userRole === 'Manager';
  }
  isAdmin(): boolean {
    return this.userRole === 'Admin';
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
    this.dataSource.set(this.originalDataSource.filter(i => 
      matchesTableSearch(val, i.itemName, i.serialNumber, i.category, i.location, i.status)
    ));
  }

  /** --- Add Dialog --- */
  openAddDialog() {
    const dialogRef = this.dialog.open(InventoryAddDialogComponent, {
      width: '500px',
      disableClose: true
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.addNewItem(result);
      }
    });
  }

  private addNewItem(itemData: any) {
    if (!itemData.itemName?.trim()) {
      this.snack.open('Item name is required', 'OK', { duration: 3000 });
      return;
    }

    if (!itemData.quantity || itemData.quantity < 0) {
      this.snack.open('Quantity must be 0 or greater', 'OK', { duration: 3000 });
      return;
    }

    const newItemRequest: CreatePictoInventoryRequest = {
      itemName: itemData.itemName,
      serialNumber: itemData.serialNumber || '',
      description: itemData.description || '',
      category: itemData.category || '',
      quantity: itemData.quantity || 0,
      unit: itemData.unit || '',
      location: itemData.location || '',
      status: itemData.status || 'Available',
      stockThreshold: itemData.stockThreshold || 10
    };

    this.inventoryService.createInventory(newItemRequest).subscribe({
      next: (createdItem) => {
        this.dataSource.set([createdItem, ...this.dataSource()]);
        this.originalDataSource.push(createdItem);
        this.snack.open('Item added successfully', 'OK', { duration: 2000 });
      },
      error: (err) => {
        console.error('Error adding inventory item:', err);
        this.snack.open(err.message || 'Failed to add item', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Edit Dialog --- */
  openEditDialog(item: PictoInventory) {
    const dialogRef = this.dialog.open(InventoryEditDialogComponent, {
      width: '500px',
      disableClose: true,
      data: { item }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.updateItem(item.itemId, result);
      }
    });
  }

  private updateItem(itemId: number, updatedData: any) {
    if (!updatedData?.itemName?.trim()) {
      this.snack.open('Item name is required', 'OK', { duration: 3000 });
      return;
    }

    const updateRequest: UpdatePictoInventoryRequest = {
      itemId: itemId,
      itemName: updatedData.itemName,       
      serialNumber: updatedData.serialNumber || '',
      description: updatedData.description || '',
      category: updatedData.category || '',
      quantity: updatedData.quantity || 0,
      unit: updatedData.unit || '',
      location: updatedData.location || '',
      status: updatedData.status || 'Available',
      stockThreshold: updatedData.stockThreshold || 10
    };

    this.inventoryService.updateInventory(itemId, updateRequest).subscribe({
      next: (updatedItem) => {
        this.dataSource.set(
          this.dataSource().map(i => i.itemId === itemId ? { ...i, ...updatedItem } : i)
        );

        this.originalDataSource = this.originalDataSource.map(i =>
          i.itemId === itemId ? { ...i, ...updatedItem } : i
        );

        this.snack.open('Item updated successfully', 'OK', { duration: 2000 });
      },
      error: (err) => {
        console.error('Error updating inventory item:', err);
        this.snack.open(err.message || 'Failed to update item', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Delete Dialog --- */
  openDeleteDialog(items: PictoInventory[] | null) {
    if (!items || !items.length) return;

    const isBulk = items.length > 1;

    const dialogRef = this.dialog.open(InventoryDeleteDialogComponent, {
      width: '400px',
      data: { items, isBulk }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (isBulk) {
          this.deleteSelected(items);
        } else {
          this.deleteItem(items[0].itemId);
        }
      }
    });
  }

  private deleteItem(itemId: number) {
    if (!itemId) {
      this.snack.open('Invalid item ID', 'OK', { duration: 3000 });
      return;
    }

    // Get current user info for tracking
    const currentUsername = this.currentUser?.username || 'Unknown User';
    const reason = `Deleted by ${currentUsername}`;
    
    console.log('Deleting item with user:', currentUsername);

    this.inventoryService.softDeleteInventory(itemId, reason, currentUsername).subscribe({
      next: () => {
        this.dataSource.set(this.dataSource().filter(i => i.itemId !== itemId));
        this.originalDataSource = this.originalDataSource.filter(i => i.itemId !== itemId);
        this.snack.open('Item archived successfully', 'OK', { duration: 2000 });
      },
      error: err => {
        console.error('Error archiving inventory item:', err);
        this.snack.open(err.message || 'Failed to archive item. Please try again.', 'OK', { duration: 3000 });
      }
    });
  }

  private deleteSelected(items: PictoInventory[]) {
    const ids = items.map(item => item.itemId);
    this.inventoryService.softDeleteInventoryBulk(ids).subscribe({
      next: () => {
        this.dataSource.set(this.dataSource().filter(i => !ids.includes(i.itemId)));
        this.originalDataSource = this.originalDataSource.filter(i => !ids.includes(i.itemId));
        this.snack.open(`${ids.length} item(s) archived successfully`, 'OK', { duration: 2000 });
      },
      error: err => {
        console.error('Error archiving selected items:', err);
        this.snack.open(err.message || 'Failed to archive selected items. Please try again.', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Selection Methods --- */
  isAllSelected(): boolean { return this.paging.allSelected(this.dataSource()); }
  isIndeterminate(): boolean { return this.paging.isIndeterminate(this.dataSource()); }
  toggleAllSelection(): void { this.dataSource.update(rows => this.paging.toggleSelection(rows)); }

  getSelectedCount(): number { 
    return this.dataSource().filter(r => r.selected).length; 
  }
  
  getSelectedItem(): PictoInventory | null { 
    return this.dataSource().find(r => r.selected) || null; 
  }

  getSelectedItems(): PictoInventory[] {
    return this.dataSource().filter(r => r.selected);
  }

  /** --- Export CSV --- */
  exportCSV() {
    const rows = this.dataSource(); 
    if (!rows.length) { 
      this.snack.open('No data to export', 'OK', { duration: 2000 }); 
      return; 
    }
    
    const headers = ['ID','Serial Number','Name','Description','Category','Quantity','Unit','Location','Status','Date Added','Stock Threshold'];
    const csvContent = [
      headers.join(','),
      ...rows.map(r => [
        r.itemId,
        r.serialNumber || '',
        r.itemName,
        r.description || '',
        r.category || '',
        r.quantity,
        r.unit || '',
        r.location || '',
        r.status,
        r.dateAdded,
        r.stockThreshold
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventory_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.snack.open('CSV exported successfully', 'OK', { duration: 2000 });
  }
}