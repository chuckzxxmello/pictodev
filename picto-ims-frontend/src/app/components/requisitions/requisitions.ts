import { TablePager, TablePaging } from '../tables/table-pager';
import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
// Import FormsModule here
import { ReactiveFormsModule, FormBuilder, FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EMPTY, Subject, Subscription, catchError, debounceTime, merge, startWith, switchMap } from 'rxjs';
import { SidebarComponent } from '../../sidebar/sidebar.components';
import {
  RequisitionsService,
  RequisitionForm,
  SearchParams
} from '../../services/requisitions.service';

import { RequisitionAddDialogComponent } from './requisitions.add';
import { RequisitionEditDialogComponent } from './requisitions.edit';
import { RequisitionDeleteDialogComponent } from './requisitions.delete';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-requisitions',
  standalone: true,
  // Add FormsModule to the imports array
  imports: [
    TablePager,
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    FormsModule, 
    MatTableModule,
    MatCheckboxModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    SidebarComponent
  ],
  template: `
  <div class="layout">
    <app-sidebar />

    <div class="content">
      <header class="top-header">
        <div class="header-left">
          <h1>Requisitions</h1>
          <p>Requests, approvals and releases</p>
        </div>
        <div class="header-right">
          <img src="assets/images/header-right.png" alt="Provincial Government of Cavite" class="header-img">
        </div>
      </header>

      <div class="content-area">
        <div class="table-section">

          <div class="table-controls">
            <div class="controls-left">
              @if (getSelectedCount()) { <span class="pictoselected">{{ getSelectedCount() }} selected</span> }
              <button mat-stroked-button (click)="exportCSV()">Export CSV</button>

              <ng-container *ngIf="isAdmin() || isManager()">
                <button mat-stroked-button class="add-btn" (click)="openAddDialog()">+ Add request</button>
                <button mat-stroked-button [disabled]="getSelectedCount() !== 1"
                        (click)="openEditDialog(getSelectedItem()!)">Edit</button>
                <button mat-stroked-button color="warn" [disabled]="getSelectedCount()===0"
                        (click)="openDeleteDialog(getSelectedItems())">Archive</button>
              </ng-container>

              
            </div>

            <div class="controls-right" [formGroup]="searchForm">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>RS Number</mat-label>
                <input matInput formControlName="rsNumber" placeholder="Enter RS...">
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>RF Number</mat-label>
                <input matInput formControlName="rfNumber" placeholder="Enter RF...">
              </mat-form-field>
            
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Requester</mat-label>
                <input matInput formControlName="requesterName" placeholder="Enter name...">
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Department</mat-label>
                <input matInput formControlName="department" placeholder="Enter department...">
              </mat-form-field>

              <label class="pictofilter">Workflow
                <select formControlName="status">
                  <option value="">All statuses</option><option>Pending</option><option>Checked</option>
                  <option>Approved</option><option>Issued</option><option>Completed</option>
                </select>
              </label>
              <app-table-pager [paging]="paging" [total]="dataSource().length" />
            </div>
          </div>

          <div class="table-container">
              <table mat-table [dataSource]="paging.slice(dataSource())" class="data-table">

                <ng-container matColumnDef="select">
                  <th mat-header-cell *matHeaderCellDef>
                    <mat-checkbox aria-label="Select all rows on this page" [checked]="isAllSelected()" [indeterminate]="isIndeterminate()" (change)="toggleAllSelection()"></mat-checkbox>
                  </th>
                  <td mat-cell *matCellDef="let row">
                    <mat-checkbox [(ngModel)]="row.selected" (ngModelChange)="$event ? null : clearSelection()"></mat-checkbox>
                  </td>
                </ng-container>

                <ng-container matColumnDef="rfId">
                  <th mat-header-cell *matHeaderCellDef>RF ID</th>
                  <td mat-cell *matCellDef="let element">{{ element.rfId }}</td>
                </ng-container>

                <ng-container matColumnDef="rsNumber">
                  <th mat-header-cell *matHeaderCellDef>RS Number</th>
                  <td mat-cell *matCellDef="let element">{{ element.rsNumber || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="rfNumber">
                  <th mat-header-cell *matHeaderCellDef>RF Number</th>
                  <td mat-cell *matCellDef="let element">{{ element.rfNumber || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="requesterName">
                  <th mat-header-cell *matHeaderCellDef>Requester Name</th>
                  <td mat-cell *matCellDef="let element">{{ element.requesterName }}</td>
                </ng-container>

                <ng-container matColumnDef="requesterPosition">
                  <th mat-header-cell *matHeaderCellDef>Requester Position</th>
                  <td mat-cell *matCellDef="let element">{{ element.requesterPosition }}</td>
                </ng-container>

                <ng-container matColumnDef="department">
                  <th mat-header-cell *matHeaderCellDef>Department</th>
                  <td mat-cell *matCellDef="let element">{{ element.department }}</td>
                </ng-container>

                <ng-container matColumnDef="purpose">
                  <th mat-header-cell *matHeaderCellDef>Purpose</th>
                  <td mat-cell *matCellDef="let element">{{ element.purpose }}</td>
                </ng-container>

                <ng-container matColumnDef="dateRequested">
                  <th mat-header-cell *matHeaderCellDef>Date Requested</th>
                  <td mat-cell *matCellDef="let element">{{ element.dateRequested | date:'short' }}</td>
                </ng-container>

                <ng-container matColumnDef="workflowStatus">
                  <th mat-header-cell *matHeaderCellDef>Status</th>
                  <td mat-cell *matCellDef="let element"><span class="pictostatus">{{ element.workflowStatus }}</span></td>
                </ng-container>

                <ng-container matColumnDef="checkedByName">
                  <th mat-header-cell *matHeaderCellDef>Checked By</th>
                  <td mat-cell *matCellDef="let element">{{ element.checkedByName || 'N/A' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="checkedByPosition">
                  <th mat-header-cell *matHeaderCellDef>Checker Position</th>
                  <td mat-cell *matCellDef="let element">{{ element.checkedByPosition || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="checkedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Checked</th>
                  <td mat-cell *matCellDef="let element">{{ element.checkedByDate | date:'short' }}</td>
                </ng-container>

                <ng-container matColumnDef="approvedByName">
                  <th mat-header-cell *matHeaderCellDef>Approved By</th>
                  <td mat-cell *matCellDef="let element">{{ element.approvedByName || 'N/A' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="approvedByPosition">
                  <th mat-header-cell *matHeaderCellDef>Approver Position</th>
                  <td mat-cell *matCellDef="let element">{{ element.approvedByPosition || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="approvedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Approved</th>
                  <td mat-cell *matCellDef="let element">{{ element.approvedByDate | date:'short' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="issuedByName">
                  <th mat-header-cell *matHeaderCellDef>Issued By</th>
                  <td mat-cell *matCellDef="let element">{{ element.issuedByName || 'N/A' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="issuedByPosition">
                  <th mat-header-cell *matHeaderCellDef>Issuer Position</th>
                  <td mat-cell *matCellDef="let element">{{ element.issuedByPosition || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="issuedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Issued</th>
                  <td mat-cell *matCellDef="let element">{{ element.issuedByDate | date:'short' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="receivedByName">
                  <th mat-header-cell *matHeaderCellDef>Received By</th>
                  <td mat-cell *matCellDef="let element">{{ element.receivedByName || 'N/A' }}</td>
                </ng-container>
                
                <ng-container matColumnDef="receivedByPosition">
                  <th mat-header-cell *matHeaderCellDef>Receiver Position</th>
                  <td mat-cell *matCellDef="let element">{{ element.receivedByPosition || 'N/A' }}</td>
                </ng-container>

                <ng-container matColumnDef="receivedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Received</th>
                  <td mat-cell *matCellDef="let element">{{ element.receivedByDate | date:'short' }}</td>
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
export class Requisitions implements OnInit, OnDestroy {
  readonly paging = new TablePaging();
  private service = inject(RequisitionsService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  private subscriptions = new Subscription();
  private readonly reload = new Subject<void>();
  userRole = ''; // track role
  currentUser = this.auth.getCurrentUser();

  ngOnInit() {
    this.userRole = this.auth.getCurrentUser()?.role ?? '';
    this.subscriptions.add(merge(this.reload, this.searchForm.valueChanges.pipe(debounceTime(300))).pipe(
      startWith(undefined),
      switchMap(() => {
        const query = this.searchForm.getRawValue();
        const params: SearchParams = {
          requesterName: query.requesterName?.trim() || undefined,
          department: query.department?.trim() || undefined,
          rsNumber: query.rsNumber?.trim() || undefined,
          rfNumber: query.rfNumber?.trim() || undefined,
          status: query.status || undefined
        };
        const result = Object.values(params).some(Boolean) ? this.service.search(params) : this.service.getAll();
        return result.pipe(catchError(error => {
          console.error(error);
          this.snack.open('Could not load requisitions', 'OK', { duration: 3000 });
          return EMPTY;
        }));
      })
    ).subscribe(requisitions => {
      this.paging.reset();
      this.dataSource.set(requisitions);
    }));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  // Role helper
  isUser(): boolean {
    return this.userRole === 'User';
  }
  isManager(): boolean {
    return this.userRole === 'Manager';
  }
  isAdmin(): boolean {
    return this.userRole === 'Admin';
  }
  dataSource = signal<RequisitionForm[]>([]);
  displayedColumns = [
    'select', 
    'rfId', 
    'rsNumber', 
    'rfNumber', 
    'requesterName', 
    'requesterPosition', 
    'department', 
    'purpose', 
    'dateRequested', 
    'workflowStatus',
    'checkedByName', 
    'checkedByPosition', 
    'checkedByDate', 
    'approvedByName', 
    'approvedByPosition', 
    'approvedByDate', 
    'issuedByName', 
    'issuedByPosition', 
    'issuedByDate', 
    'receivedByName', 
    'receivedByPosition', 
    'receivedByDate',
  ];
  
  searchForm = this.fb.group({
    requesterName: [''],
    department: [''],
    rsNumber: [''],
    rfNumber: [''],
    status: ['']
  });

  /** --- Add Dialog --- */
  openAddDialog() {
    const dialogRef = this.dialog.open(RequisitionAddDialogComponent, { width: '600px', disableClose: true });
    dialogRef.afterClosed().subscribe((payload?: Partial<RequisitionForm>) => {
      if (payload) this.addRequisition(payload);
    });
  }

  private addRequisition(data: Partial<RequisitionForm>) {
    this.service.create(data).subscribe({
      next: () => {
        this.reload.next();
        this.snack.open('Requisition added successfully', 'OK', { duration: 2000 });
      },
      error: e => {
        console.error(e);
        this.snack.open('Failed to add requisition', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Edit Dialog --- */
  openEditDialog(item: RequisitionForm) {
    const dialogRef = this.dialog.open(RequisitionEditDialogComponent, {
      width: '600px',
      disableClose: true,
      data: { item }
    });
    dialogRef.afterClosed().subscribe((payload?: Partial<RequisitionForm>) => {
      if (payload) this.updateRequisition(item.rfId, payload);
    });
  }

  private updateRequisition(id: string, data: Partial<RequisitionForm>) {
    this.service.update(id, data).subscribe({
      next: () => {
        this.reload.next();
        this.snack.open('Updated successfully', 'OK', { duration: 2000 });
      },
      error: e => {
        console.error(e);
        this.snack.open('Failed to update', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Delete (Archive) --- */
  openDeleteDialog(items: RequisitionForm[]) {
    if (!items.length) return;
    const dialogRef = this.dialog.open(RequisitionDeleteDialogComponent, {
      width: '480px',
      data: { items, isBulk: items.length > 1 }
    });
    dialogRef.afterClosed().subscribe(confirm => { if (confirm) this.deleteSelected(items); });
  }

  deleteSelected(items: RequisitionForm[]) {
    const ids = items.map(x => x.rfId);
    if (ids.length === 0) return;
  
    const archivedBy = this.currentUser?.username || 'Unknown User';

    const deleteObs = ids.length === 1
      ? this.service.delete(ids[0], `Archived by ${archivedBy}`, archivedBy)
      : this.service.deleteBulk(ids, `Bulk archived by ${archivedBy}`, archivedBy);
  
    deleteObs.subscribe({
      next: () => {
        this.dataSource.set(this.dataSource().filter(x => !ids.includes(x.rfId)));
        const message = ids.length === 1 ? 'Archived successfully' : `Archived ${ids.length} requisitions`;
        this.snack.open(message, 'OK', { duration: 2000 });
      },
      error: e => {
        console.error('Failed to archive', e);
        this.snack.open('Failed to archive requisition(s)', 'OK', { duration: 3000 });
      }
    });
  }

  /** --- Selection Methods --- */
  isAllSelected(): boolean { return this.paging.allSelected(this.dataSource()); }
  isIndeterminate(): boolean { return this.paging.isIndeterminate(this.dataSource()); }
  toggleAllSelection(): void { this.dataSource.update(rows => this.paging.toggleSelection(rows)); }

  getSelectedCount() { return this.dataSource().filter(r => r.selected).length; }
  getSelectedItem() {
    const selected = this.dataSource().filter(r => r.selected);
    return selected.length === 1 ? selected[0] : null;
  }
  getSelectedItems() { return this.dataSource().filter(r => r.selected); }
  clearSelection() {
    this.dataSource.update(values => values.map(r => ({...r, selected: false})));
  }

  /** --- Export --- */
  exportCSV() {
    const rows = this.dataSource();
    if (rows.length === 0) {
      this.snack.open('No data to export', 'OK', { duration: 2000 });
      return;
    }

    const headers = [
      'rfId', 'rsNumber', 'rfNumber', 'requesterName', 'requesterPosition', 'department',
      'purpose', 'dateRequested', 'workflowStatus', 'checkedByName', 'checkedByPosition', 'checkedByDate',
      'approvedByName', 'approvedByPosition', 'approvedByDate', 'issuedByName', 'issuedByPosition',
      'issuedByDate', 'receivedByName', 'receivedByPosition', 'receivedByDate'
    ];
    
    const formatDate = (dateString: string | undefined) => {
      return dateString ? new Date(dateString).toLocaleString() : '';
    };

    const csvRows = rows.map(row => [
      row.rfId,
      row.rsNumber,
      row.rfNumber,
      row.requesterName,
      row.requesterPosition,
      row.department,
      row.purpose,
      formatDate(row.dateRequested),
      row.workflowStatus,
      row.checkedByName,
      row.checkedByPosition,
      formatDate(row.checkedByDate),
      row.approvedByName,
      row.approvedByPosition,
      formatDate(row.approvedByDate),
      row.issuedByName,
      row.issuedByPosition,
      formatDate(row.issuedByDate),
      row.receivedByName,
      row.receivedByPosition,
      formatDate(row.receivedByDate),
    ].map(value => `"${String(value || '').replace(/"/g, '""')}"`).join(','));

    const csvContent = [headers.join(','), ...csvRows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `requisitions_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);

    this.snack.open('CSV exported successfully', 'OK', { duration: 2000 });
  }
}
