import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-requisition-add-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title class="dialog-title">Add Requisition</h2>

      <form [formGroup]="form" class="dialog-form" (ngSubmit)="submit()">
        <div class="form-grid">

          <mat-form-field appearance="outline" class="form-field">
            <mat-label>Requester Name *</mat-label>
            <input matInput formControlName="requesterName" required>
            <mat-error *ngIf="form.get('requesterName')?.hasError('required')">Requester name is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="form-field">
            <mat-label>Requester Position *</mat-label>
            <input matInput formControlName="requesterPosition" required>
            <mat-error *ngIf="form.get('requesterPosition')?.hasError('required')">Requester position is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="form-field">
            <mat-label>Department *</mat-label>
            <input matInput formControlName="department" required>
            <mat-error *ngIf="form.get('department')?.hasError('required')">Department is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="form-field full-width">
            <mat-label>Purpose *</mat-label>
            <textarea matInput formControlName="purpose" required cdkTextareaAutosize #autosize="cdkTextareaAutosize" cdkAutosizeMinRows="2"></textarea>
            <mat-error *ngIf="form.get('purpose')?.hasError('required')">Purpose is required</mat-error>
          </mat-form-field>
          
        </div>

        <div class="dialog-actions">
          <button mat-stroked-button type="button" (click)="close()">Cancel</button>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">Add Requisition</button>
        </div>
      </form>
    </div>
  `
})
export class RequisitionAddDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RequisitionAddDialogComponent>);

  form = this.fb.group({
    requesterName: ['', Validators.required],
    requesterPosition: ['', Validators.required],
    department: ['', Validators.required],
    purpose: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(this.form.value);
  }

  close(): void {
    this.dialogRef.close();
  }
}