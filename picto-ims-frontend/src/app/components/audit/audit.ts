import { TablePager, TablePaging } from '../tables/table-pager';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Subject, catchError, debounceTime, map, merge, of, startWith, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';
import { SidebarComponent } from '../../sidebar/sidebar.components';

interface AuditEntry {
  id: number;
  occurredAt: string;
  action: string;
  actorUsername: string;
  actorRole: string;
  target: string | null;
  previousRole: string | null;
  newRole: string | null;
}

interface AuditPage {
  items: AuditEntry[];
  total: number;
  page: number;
}

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [DatePipe, MatButtonModule, SidebarComponent, TablePager],
  template: `
    <div class="layout">
      <app-sidebar />
      <main class="content">
      <header class="top-header">
        <div class="header-left">
          <h1>Role Audit</h1>
          <p>Account and inventory activity</p>
        </div>
        <div class="header-right">
          <img src="assets/images/header-right.png" alt="Provincial Government of Cavite" class="header-img">
        </div>
      </header>
      <div class="content-area"><section class="table-section">
          <div class="audit-tools">
            <label class="pictofilter"><span class="pictosr">Filter audit activity</span>
              <input type="search" maxlength="120" placeholder="Account, role or activity" (input)="filter($event)">
            </label>
            <app-table-pager [paging]="paging" [total]="total" (changed)="reload.next()" />
            <button mat-stroked-button (click)="reload.next()" [disabled]="loading">Refresh</button>
          </div>
        @if (error) {
          <p role="alert">{{ error }}</p>
        }
        @if (loading && entries.length === 0) {
          <p role="status">Loading activity…</p>
        } @else if (!error && entries.length === 0) {
          <p>No activity recorded yet.</p>
        }
        @if (entries.length > 0) {
          <div class="table-wrap" tabindex="0" aria-label="Audit activity">
            <table aria-label="Role audit activity">
              <thead>
                <tr>
                  <th scope="col">Date and time</th><th scope="col">Account</th><th scope="col">Role</th>
                  <th scope="col">Activity</th><th scope="col">Target</th><th scope="col">Role change</th>
                </tr>
              </thead>
              <tbody>
                @for (entry of entries; track entry.id) {
                  <tr>
                    <td>{{ entry.occurredAt | date:'medium' }}</td>
                    <td>{{ entry.actorUsername }}</td>
                    <td><span class="role-badge">{{ entry.actorRole }}</span></td>
                    <td><strong>{{ entry.action }}</strong></td>
                    <td>{{ entry.target || '—' }}</td>
                    <td>
                      @if (entry.previousRole && entry.newRole) {
                        {{ entry.previousRole }} → {{ entry.newRole }}
                      } @else {
                        {{ entry.newRole || entry.previousRole || '—' }}
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section></div></main>
    </div>
  `
})
export class Audit implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly filterInput = new Subject<string>();
  private search = '';
  readonly reload = new Subject<void>();
  readonly paging = new TablePaging();
  entries: AuditEntry[] = [];
  total = 0;
  loading = false;
  error = '';

  ngOnInit(): void {
    const search = this.filterInput.pipe(debounceTime(280), map(value => {
      this.search = value.trim();
      this.paging.reset();
    }));
    merge(this.reload, search).pipe(
      startWith(undefined),
      switchMap(() => {
        this.loading = true;
        this.error = '';
        const params = new HttpParams().set('search', this.search)
          .set('pageSize', this.paging.size()).set('page', this.paging.offset() + 1);
        return this.http.get<AuditPage>(`${environment.apiUrl}/audit`, { params }).pipe(
          catchError(error => {
            this.error = error instanceof HttpErrorResponse && error.status === 403
              ? 'Only administrators can view this activity.' : 'Could not load audit activity.';
            return of(null);
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(page => {
      this.entries = page?.items ?? [];
      this.total = page?.total ?? 0;
      this.paging.offset.set((page?.page ?? 1) - 1);
      this.loading = false;
    });
  }

  filter(event: Event): void {
    this.filterInput.next((event.target as HTMLInputElement).value);
  }
}
