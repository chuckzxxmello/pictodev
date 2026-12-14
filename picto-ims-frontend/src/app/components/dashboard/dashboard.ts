import { TablePager, TablePaging, matchesTableSearch } from '../tables/table-pager';
import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ArchivedStockTotal, InventoryService, PictoInventory } from '../../services/inventory.service';
import { RequisitionsService, RequisitionForm } from '../../services/requisitions.service';
import { User } from '../../models';
import { Subscription, firstValueFrom } from 'rxjs';
import { SidebarComponent } from '../../sidebar/sidebar.components';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';



interface CategoryConsumption {
  category: string;
  monthlyData: MonthlyConsumption[];
  color: string;
}

interface MonthlyConsumption {
  month: string;
  count: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    TablePager,
    CommonModule, 
    RouterModule,
    SidebarComponent, 
    MatTableModule, 
    MatButtonModule,
    MatSelectModule,
    FormsModule
  ],
  template: `
  <div class="layout">
    <app-sidebar />

    <div class="content">
      <header class="top-header">
        <div class="header-left">
          <h1>Dashboard</h1>
          <p>Stock levels and recent activity</p>
        </div>
        <div class="header-right">
          <img src="assets/images/header-right.png" alt="Provincial Government of Cavite" class="header-img">
        </div>
      </header>

      <div class="content-area">
        <div class="dashboard-grid">

          <div class="overview">
            <section class="dashboard-card">
              <div class="card-header"><h3>Inventory by category</h3><span>Item records</span></div>
              <div class="breakdown">
                @for (row of breakdown(); track row.category) {
                  <div class="category">
                    <span>{{ row.category }}</span>
                    <div><i [style.width.%]="row.share" [style.background]="row.color"></i></div>
                    <strong>{{ row.count | number }}</strong>
                  </div>
                }
              </div>
            </section>
            <section class="dashboard-card">
              <div class="card-header">
                <h3>Archived stock</h3>
                <div class="filter-controls">
                  <select aria-label="Time period" [ngModel]="selectedChartPeriod()" (ngModelChange)="onChartPeriodChange($event)">
                    <option value="6months">Last 6 months</option>
                    <option value="12months">Last 12 months</option>
                    <option value="currentYear">This year</option>
                  </select>
                  <select aria-label="Filter by month" [ngModel]="selectedMonthFilter()" (ngModelChange)="selectedMonthFilter.set($event)">
                    <option value="all">All months</option>
                    @for (month of availableMonths(); track month.value) {
                      <option [value]="month.value">{{ month.label }}</option>
                    }
                  </select>
                </div>
              </div>
              @if (archiveAnalyticsUnavailable() || !hasArchivedStock()) {
                <div class="archive-empty">
                  <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <rect x="5" y="8" width="38" height="8" rx="2"/><path d="M9 16v22h30V16M19 23h10"/>
                  </svg>
                  {{ archiveAnalyticsUnavailable() ? 'Could not load archive totals.' : 'No stock archived in this period.' }}
                </div>
              } @else {
                <div class="chart" tabindex="0" aria-label="Monthly archived quantities">
                  @for (bar of bars(); track bar.month) {
                    <div class="bar">
                      <strong>{{ bar.total }}</strong>
                      @for (part of bar.parts; track part.category) {
                        <i [style.height.px]="part.height" [style.background]="part.color"
                           [title]="part.category + ' · ' + part.count"><span class="pictosr">{{ part.category }} {{ part.count }}</span></i>
                      }
                      <span [title]="bar.month">{{ bar.label }}</span>
                    </div>
                  }
                </div>
                <div class="legend">
                  @for (cat of filteredCategoryData(); track cat.category) {
                    <span><i [style.background]="cat.color"></i>{{ cat.category }} · {{ cat.totalConsumption }}</span>
                  }
                </div>
              }
            </section>
          </div>

          <!-- Recent Items -->
          <div class="dashboard-card">
            <div class="card-header">
              <h3>Recent Items</h3>
              <div class="filter-controls">
                <select [ngModel]="selectedPeriod()" (ngModelChange)="selectedPeriod.set($event); recentPaging.reset()" class="period-select">
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
                <button mat-stroked-button class="export-btn" (click)="exportRecentCSV()">Export</button>
                <label class="pictofilter"><span class="pictosr">Search items</span>
                  <input type="search" placeholder="Search items" (input)="recentSearch.set($any($event.target).value); recentPaging.reset()">
                </label>
                <app-table-pager [paging]="recentPaging" [total]="filteredRecentItems().length" />
              </div>
            </div>
            <div class="table-container">
              <table mat-table [dataSource]="recentPaging.slice(filteredRecentItems())" class="data-table">
                
                <ng-container matColumnDef="item_id">
                  <th mat-header-cell *matHeaderCellDef>ID</th>
                  <td mat-cell *matCellDef="let element">{{element.itemId}}</td>
                </ng-container>

                <ng-container matColumnDef="itemName">
                  <th mat-header-cell *matHeaderCellDef>Name</th>
                  <td mat-cell *matCellDef="let element">{{element.itemName}}</td>
                </ng-container>

                <ng-container matColumnDef="serialNumber">
                  <th mat-header-cell *matHeaderCellDef>Serial Number</th>
                  <td mat-cell *matCellDef="let element">{{element.serialNumber}}</td>
                </ng-container>

                <ng-container matColumnDef="category">
                  <th mat-header-cell *matHeaderCellDef>Category</th>
                  <td mat-cell *matCellDef="let element">{{element.category}}</td>
                </ng-container>

                <ng-container matColumnDef="quantity">
                  <th mat-header-cell *matHeaderCellDef>Qty</th>
                  <td mat-cell *matCellDef="let element">{{element.quantity}}</td>
                </ng-container>

                <ng-container matColumnDef="location">
                  <th mat-header-cell *matHeaderCellDef>Location</th>
                  <td mat-cell *matCellDef="let element">{{element.location}}</td>
                </ng-container>

                <ng-container matColumnDef="dateAdded">
                  <th mat-header-cell *matHeaderCellDef>Date Added</th>
                  <td mat-cell *matCellDef="let element">{{element.dateAdded | date:'mediumDate'}}</td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="recentItemsColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: recentItemsColumns;"></tr>
              </table>
              
              <div *ngIf="filteredRecentItems().length === 0" class="no-data">
                No recent items found for the selected period.
              </div>
            </div>
          </div>

          <!-- Stock Alerts -->
          <div class="dashboard-card">
            <div class="card-header">
              <h3>Stock Alerts</h3>
              <div class="filter-controls">
                <span class="alert-count">{{lowStockItems().length}} items low in stock</span>
                <button mat-stroked-button class="export-btn" (click)="exportStockAlertsCSV()">Export</button>
                <label class="pictofilter"><span class="pictosr">Search items</span>
                  <input type="search" placeholder="Search items" (input)="stockSearch.set($any($event.target).value); stockPaging.reset()">
                </label>
                <app-table-pager [paging]="stockPaging" [total]="lowStockItems().length" />
              </div>
            </div>
            <div class="table-container">
              <table mat-table [dataSource]="stockPaging.slice(lowStockItems())" class="data-table">
                
                <ng-container matColumnDef="item_id">
                  <th mat-header-cell *matHeaderCellDef>ID</th>
                  <td mat-cell *matCellDef="let element">{{element.itemId}}</td>
                </ng-container>

                <ng-container matColumnDef="itemName">
                  <th mat-header-cell *matHeaderCellDef>Name</th>
                  <td mat-cell *matCellDef="let element">{{element.itemName}}</td>
                </ng-container>

                <ng-container matColumnDef="serialNumber">
                  <th mat-header-cell *matHeaderCellDef>Serial Number</th>
                  <td mat-cell *matCellDef="let element">{{element.serialNumber}}</td>
                </ng-container>

                <ng-container matColumnDef="category">
                  <th mat-header-cell *matHeaderCellDef>Category</th>
                  <td mat-cell *matCellDef="let element">{{element.category}}</td>
                </ng-container>

                <ng-container matColumnDef="quantity">
                  <th mat-header-cell *matHeaderCellDef>
                    <span class="quantity-header">Qty <span class="low-stock-indicator"></span></span>
                  </th>
                  <td mat-cell *matCellDef="let element">
                    <span class="low-stock-qty">{{element.quantity}}</span>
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

                <tr mat-header-row *matHeaderRowDef="stockAlertsColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: stockAlertsColumns;" class="alert-row"></tr>
              </table>

              <div *ngIf="lowStockItems().length === 0" class="no-data">
                All items are well stocked!
              </div>
            </div>
          </div>

          <!-- Recent Requisition Requests -->
          <div class="dashboard-card">
            <div class="card-header">
              <h3>Recent Requisition Requests</h3>
              <div class="filter-controls">
                <label class="pictofilter"><span class="pictosr">Requisition period</span>
                  <select [ngModel]="requisitionPeriod()" (ngModelChange)="requisitionPeriod.set($event); requisitionPaging.reset()">
                    <option value="recent">Last 30 days</option><option value="all">All dates</option>
                  </select>
                </label>
                <span class="request-count">{{recentRequisitions().length}} recent requests</span>
                <button mat-stroked-button class="export-btn" (click)="exportRequisitionsCSV()">Export</button>
                <label class="pictofilter"><span class="pictosr">Search requisitions</span>
                  <input type="search" placeholder="Search requisitions" (input)="requisitionSearch.set($any($event.target).value); requisitionPaging.reset()">
                </label>
                <app-table-pager [paging]="requisitionPaging" [total]="recentRequisitions().length" />
              </div>
            </div>
            <div class="table-container">
              <table mat-table [dataSource]="requisitionPaging.slice(recentRequisitions())" class="data-table">
                
                <ng-container matColumnDef="rsNumber">
                  <th mat-header-cell *matHeaderCellDef>
                    <span class="highlighted-header">RS Number</span>
                  </th>
                  <td mat-cell *matCellDef="let element">
                    <span class="highlighted-field">{{element.rsNumber || 'N/A'}}</span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="rfNumber">
                  <th mat-header-cell *matHeaderCellDef>
                    <span class="highlighted-header">RF Number</span>
                  </th>
                  <td mat-cell *matCellDef="let element">
                    <span class="highlighted-field">{{element.rfNumber || 'N/A'}}</span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="requesterName">
                  <th mat-header-cell *matHeaderCellDef>Requester Name</th>
                  <td mat-cell *matCellDef="let element">{{element.requesterName}}</td>
                </ng-container>

                <ng-container matColumnDef="requesterPosition">
                  <th mat-header-cell *matHeaderCellDef>Requester Position</th>
                  <td mat-cell *matCellDef="let element">{{element.requesterPosition || 'N/A'}}</td>
                </ng-container>

                <ng-container matColumnDef="department">
                  <th mat-header-cell *matHeaderCellDef>Department</th>
                  <td mat-cell *matCellDef="let element">{{element.department}}</td>
                </ng-container>

                <ng-container matColumnDef="approvedByName">
                  <th mat-header-cell *matHeaderCellDef>Approved By</th>
                  <td mat-cell *matCellDef="let element">{{element.approvedByName || 'Pending'}}</td>
                </ng-container>

                <ng-container matColumnDef="approvedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Approved</th>
                  <td mat-cell *matCellDef="let element">{{element.approvedByDate ? (element.approvedByDate | date:'mediumDate') : 'N/A'}}</td>
                </ng-container>

                <ng-container matColumnDef="issuedByName">
                  <th mat-header-cell *matHeaderCellDef>Issued By</th>
                  <td mat-cell *matCellDef="let element">{{element.issuedByName || 'Pending'}}</td>
                </ng-container>

                <ng-container matColumnDef="issuedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Issued</th>
                  <td mat-cell *matCellDef="let element">{{element.issuedByDate ? (element.issuedByDate | date:'mediumDate') : 'N/A'}}</td>
                </ng-container>

                <ng-container matColumnDef="receivedByName">
                  <th mat-header-cell *matHeaderCellDef>Received By</th>
                  <td mat-cell *matCellDef="let element">{{element.receivedByName || 'Pending'}}</td>
                </ng-container>

                <ng-container matColumnDef="receivedByDate">
                  <th mat-header-cell *matHeaderCellDef>Date Received</th>
                  <td mat-cell *matCellDef="let element">{{element.receivedByDate ? (element.receivedByDate | date:'mediumDate') : 'N/A'}}</td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="requisitionsColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: requisitionsColumns;"></tr>
              </table>

              <div *ngIf="recentRequisitions().length === 0" class="no-data">
                No recent requisition requests found.
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  </div>
  `
})
export class Dashboard implements OnInit, OnDestroy {
  private router = inject(Router);
  private authService = inject(AuthService);
  private inventoryService = inject(InventoryService);
  private requisitionsService = inject(RequisitionsService);
  private snackBar = inject(MatSnackBar);



  currentUser = signal<User | null>(null);
  isInitialized = false;

  // Data sources
  allInventoryItems = signal<PictoInventory[]>([]);
  allRequisitions = signal<RequisitionForm[]>([]);
  private archivedStock = signal<ArchivedStockTotal[]>([]);
  archiveAnalyticsUnavailable = signal(false);
  
  // Filter periods
  selectedPeriod = signal('month');
  selectedChartPeriod = signal('6months');
  selectedMonthFilter = signal('all');

  // Table column definitions
  recentItemsColumns = ['item_id', 'itemName', 'serialNumber', 'category', 'quantity', 'location', 'dateAdded'];
  stockAlertsColumns = ['item_id', 'itemName', 'serialNumber', 'category', 'quantity', 'unit', 'location', 'status'];
  
  // Updated requisitions columns - removed workflowStatus
  requisitionsColumns = [
    'rsNumber', 
    'rfNumber', 
    'requesterName', 
    'requesterPosition', 
    'department', 
    'approvedByName', 
    'approvedByDate', 
    'issuedByName', 
    'issuedByDate', 
    'receivedByName', 
    'receivedByDate'
  ];

  private subscriptions: Subscription = new Subscription();


  // Categories for analytics
  categories = ['Electronics', 'IT Supplies', 'Janitorial', 'Office Supplies', 'Other'];
  categoryColors = ['#245cce', '#08a49a', '#8062d6', '#e79734', '#6599f4'];

  // Computed signals for filtered data
  readonly recentPaging = new TablePaging();
  readonly recentSearch = signal('');
  filteredRecentItems = computed(() => {
    const items = this.allInventoryItems();
    const now = new Date();
    let filterDate: Date;

    switch (this.selectedPeriod()) {
      case 'week':
        filterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        filterDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'month':
      default:
        filterDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    return items
      .filter(item => matchesTableSearch(this.recentSearch(), item.itemName, item.serialNumber, item.category, item.location))
      .filter(item => {
        if (!item.dateAdded) return false;
        const itemDate = new Date(item.dateAdded);
        return itemDate >= filterDate;
      })
      .sort((a, b) => {
        if (!a.dateAdded || !b.dateAdded) return 0;
        return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
      });
  });

  readonly stockPaging = new TablePaging();
  readonly stockSearch = signal('');
  lowStockItems = computed(() => {
    return this.allInventoryItems()
      .filter(item => matchesTableSearch(this.stockSearch(), item.itemName, item.serialNumber, item.category, item.location, item.status))
      .filter(item => (item.quantity ?? 0) <= (item.stockThreshold ?? 5))
      .sort((a, b) => (a.quantity ?? 0) - (b.quantity ?? 0));
  });

  readonly requisitionPaging = new TablePaging();
  readonly requisitionSearch = signal('');
  readonly requisitionPeriod = signal('recent');
  recentRequisitions = computed(() => {
    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return this.allRequisitions()
      .filter(item => matchesTableSearch(this.requisitionSearch(), item.rsNumber, item.rfNumber, item.requesterName, item.department, item.workflowStatus))
      .filter(req => {
        if (this.requisitionPeriod() === 'all') return true;
        if (!req.dateRequested) return false;
        const reqDate = new Date(req.dateRequested);
        return reqDate >= last30Days;
      })
      .sort((a, b) => {
        const aDate = a.dateRequested ? new Date(a.dateRequested).getTime() : 0;
        const bDate = b.dateRequested ? new Date(b.dateRequested).getTime() : 0;
        return bDate - aDate;
      });
  });

  categoryConsumptionData = computed(() => {
    const months = this.generateMonthLabels(this.selectedChartPeriod());
    const categoryData = this.categories.map((category, index): CategoryConsumption => ({
      category,
      monthlyData: months.map(month => ({ month, count: 0 })),
      color: this.categoryColors[index] || '#64748b'
    }));

    for (const total of this.archivedStock()) {
      const month = `${total.year}-${String(total.month).padStart(2, '0')}`;
      const category = categoryData.find(entry => entry.category.toLowerCase() === total.category.toLowerCase())
        ?? categoryData.find(entry => entry.category === 'Other');
      const monthData = category?.monthlyData.find(entry => entry.month === month);
      if (monthData) {
        monthData.count += total.count;
      }
    }

    return categoryData;
  });

  private chartMonths = computed(() => {
    const month = this.selectedMonthFilter();
    return month === 'all' ? this.generateMonthLabels(this.selectedChartPeriod()) : [month];
  });

  hasArchivedStock = computed(() => this.filteredCategoryData().some(category => category.totalConsumption > 0));

  // Filtered category data based on month filter
  filteredCategoryData = computed(() => {
    const monthFilter = this.selectedMonthFilter();
    const allData = this.categoryConsumptionData();
    
    if (monthFilter === 'all') {
      return allData.map(cat => ({
        ...cat,
        totalConsumption: cat.monthlyData.reduce((sum, month) => sum + month.count, 0)
      }));
    }
    
    // Filter data for specific month
    return allData.map(cat => {
      const monthData = cat.monthlyData.filter(m => m.month === monthFilter);
      return {
        ...cat,
        monthlyData: monthData,
        totalConsumption: monthData.reduce((sum, month) => sum + month.count, 0)
      };
    }).filter(cat => cat.totalConsumption > 0); // Only show categories with consumption in selected month
  });

  // Available months for filtering
  availableMonths = computed(() => {
    const period = this.selectedChartPeriod();
    const monthLabels = this.generateMonthLabels(period);
    
    return monthLabels.map(month => {
      const [year, monthNum] = month.split('-');
      const date = new Date(parseInt(year), parseInt(monthNum) - 1);
      return {
        value: month,
        label: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      };
    });
  });

  async ngOnInit() {
    try {
      await this.authService.waitForInitialization();
      if (!this.authService.isLoggedIn()) {
        this.router.navigate(['/login']);
        return;
      }

      const userSub = this.authService.currentUser$.subscribe(user => this.currentUser.set(user));
      this.subscriptions.add(userSub);

      const authSub = this.authService.isAuthenticated$.subscribe(isAuth => {
        if (!isAuth) this.router.navigate(['/login']);
      });
      this.subscriptions.add(authSub);

      await this.loadDashboardData();
      this.authService.refreshAuthState();
      this.isInitialized = true;
    } catch (error) {
      console.error('Error initializing dashboard:', error);
      this.router.navigate(['/login']);
    }
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  private generateMonthLabels(period: string): string[] {
    const now = new Date();
    const labels: string[] = [];
    
    let monthsBack = 6;
    if (period === '12months') monthsBack = 12;
    else if (period === 'currentYear') monthsBack = now.getMonth() + 1;

    for (let i = monthsBack - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      labels.push(monthKey);
    }
    
    return labels;
  }

  readonly breakdown = computed(() => {
    const items = this.allInventoryItems();
    const counts = this.categories.map(() => 0);
    for (const item of items) {
      const index = this.categories.findIndex(c => c.toLowerCase() === item.category?.toLowerCase());
      counts[index < 0 ? this.categories.indexOf('Other') : index]++;
    }
    return this.categories.map((category, i) => ({
      category, color: this.categoryColors[i], count: counts[i],
      share: counts[i] * 100 / Math.max(1, items.length)
    }));
  });

  readonly bars = computed(() => {
    const groups = this.filteredCategoryData();
    const months = this.chartMonths().map((month, i) => {
      const parts = groups.map(g => ({
        category: g.category, color: g.color, count: g.monthlyData[i].count
      }));
      const label = new Date(month + '-01T12:00:00').toLocaleString('en', { month: 'short' });
      return { month, label, parts, total: parts.reduce((sum, part) => sum + part.count, 0) };
    });
    const peak = Math.max(1, ...months.map(m => m.total));
    return months.map(m => ({
      ...m, parts: m.parts.map(p => ({ ...p, height: 100 * p.count / peak }))
    }));
  });

  private async loadDashboardData() {
    try {
      // Load inventory data
      const inventory = await firstValueFrom(this.inventoryService.getAllInventory());
      this.allInventoryItems.set(inventory);

      // Load requisitions data
      const requisitions = await firstValueFrom(this.requisitionsService.getAll());
      this.allRequisitions.set(requisitions);

      try {
        const archivedStock = await firstValueFrom(this.inventoryService.getConsumptionAnalytics());
        this.archivedStock.set(archivedStock);
        this.archiveAnalyticsUnavailable.set(false);
      } catch (error) {
        this.archiveAnalyticsUnavailable.set(true);
        console.error('Could not load archived stock totals:', error);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      this.snackBar.open('Error loading dashboard data', 'OK', { duration: 3000 });
    }
  }

  exportRecentCSV() {
    const items = this.filteredRecentItems();
    if (!items.length) {
      this.snackBar.open('No recent items to export', 'OK', { duration: 2000 });
      return;
    }
    const headers = ['ID', 'Name', 'Serial Number', 'Category', 'Quantity', 'Location', 'Date Added'];
    const csvContent = [
      headers.join(','),
      ...items.map(item => [
        item.itemId,
        item.itemName,
        item.serialNumber || '',
        item.category || '',
        item.quantity,
        item.location || '',
        item.dateAdded ? new Date(item.dateAdded).toLocaleDateString() : 'N/A'
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');
    this.downloadCSV(csvContent, `recent_items_${this.selectedPeriod()}_${new Date().toISOString().split('T')[0]}.csv`);
  }

  exportStockAlertsCSV() {
    const items = this.lowStockItems();
    if (!items.length) {
      this.snackBar.open('No stock alerts to export', 'OK', { duration: 2000 });
      return;
    }
    const headers = ['ID', 'Name', 'Serial Number', 'Category', 'Quantity', 'Unit', 'Location', 'Status'];
    const csvContent = [
      headers.join(','),
      ...items.map(item => [
        item.itemId,
        item.itemName,
        item.serialNumber || '',
        item.category || '',
        item.quantity,
        item.unit || '',
        item.location || '',
        item.status
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');
    this.downloadCSV(csvContent, `stock_alerts_${new Date().toISOString().split('T')[0]}.csv`);
  }

  exportRequisitionsCSV() {
    const requisitions = this.recentRequisitions();
    if (!requisitions.length) {
      this.snackBar.open('No recent requisitions to export', 'OK', { duration: 2000 });
      return;
    }
    const headers = [
      'RS Number', 
      'RF Number', 
      'Requester Name', 
      'Requester Position', 
      'Department', 
      'Approved By', 
      'Date Approved', 
      'Issued By', 
      'Date Issued', 
      'Received By', 
      'Date Received'
    ];
    const csvContent = [
      headers.join(','),
      ...requisitions.map(req => [
        req.rsNumber || 'N/A',
        req.rfNumber || 'N/A',
        req.requesterName,
        req.requesterPosition || 'N/A',
        req.department,
        req.approvedByName || 'Pending',
        req.approvedByDate ? new Date(req.approvedByDate).toLocaleDateString() : 'N/A',
        req.issuedByName || 'Pending',
        req.issuedByDate ? new Date(req.issuedByDate).toLocaleDateString() : 'N/A',
        req.receivedByName || 'Pending',
        req.receivedByDate ? new Date(req.receivedByDate).toLocaleDateString() : 'N/A'
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');
    this.downloadCSV(csvContent, `recent_requisitions_${new Date().toISOString().split('T')[0]}.csv`);
  }

  private downloadCSV(csvContent: string, filename: string) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    this.snackBar.open('CSV exported successfully', 'OK', { duration: 2000 });
  }

  // Chart period change handler
  onChartPeriodChange(newPeriod: string) {
    this.selectedChartPeriod.set(newPeriod);
    this.selectedMonthFilter.set('all'); // Reset month filter when period changes
  }

  getDisplayName(): string {
    const user = this.currentUser();
    return user?.email?.split('@')[0] ?? user?.username ?? 'User';
  }

  getInitials(): string {
    const user = this.currentUser();
    return user?.email?.charAt(0).toUpperCase() ?? user?.username?.charAt(0).toUpperCase() ?? 'A';
  }

  isActiveRoute(route: string): boolean {
    return this.router.url.startsWith(route);
  }

  logout(): void {
    this.authService.logout();
  }
}