import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl } from '@angular/forms';

type Tabs =
  | 'kt_table_widget_5_tab_1'
  | 'kt_table_widget_5_tab_2'
  | 'kt_table_widget_5_tab_3';

interface TableDataItem {
  id: number;
  name: string;
  badge: string;
  link: string;
}

@Component({
  selector: 'app-set-up',
  templateUrl: './set-up.component.html',
})
export class SetUpComponent implements OnInit {
  productId: string | null;
  searchControl: any = new FormControl('');
  activeTab: Tabs = 'kt_table_widget_5_tab_1';
  orgId: any = localStorage.getItem('Org_Id');

  tableData: TableDataItem[] = [
    {
      id: 1,
      name: 'Departments',
      badge: 'badge-light-success',
      link: `/organization/${this.orgId}/set-up/department`,
    },
    {
      id: 2,
      name: 'Designations',
      badge: 'badge-light-warning',
      link: `/organization/${this.orgId}/set-up/designation`,
    },
    {
      id: 3,
      name: 'Member Types',
      badge: 'badge-light-primary',
      link: `/organization/${this.orgId}/set-up/member-type`,
    },
    {
      id: 4,
      name: 'Work Addresses',
      badge: 'badge-light-danger',
      link: `/organization/${this.orgId}/set-up/work-address`,
    },
    {
      id: 5,
      name: 'Tax Class',
      badge: 'badge-light-danger',
      link: `/organization/${this.orgId}/set-up/tax-class`,
    },
    {
      id: 6,
      name: 'Product Specification',
      badge: 'badge-light-danger',
      link: `/organization/${this.orgId}/set-up/product-specification`,
    },
    {
      id: 7,
      name: 'Currency Convertor',
      badge: 'badge-light-danger',
      link: `/organization/${this.orgId}/set-up/Currency-Convertor`,
    }
  ];
  filteredTableData: TableDataItem[];

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) { }

  setTab(tab: Tabs) {
    this.activeTab = tab;
  }

  activeClass(tab: Tabs) {
    return tab === this.activeTab ? 'show active' : '';
  }

  ngOnInit(): void {
    this.productId = localStorage.getItem('Org_Id');
    this.filteredTableData = this.tableData;
    this.searchControl.valueChanges.subscribe(() => {
      this.filterTableData();
    });
  }

  filterTableData(): void {
    const searchTerm = this.searchControl.value.toLowerCase();
    this.filteredTableData = this.tableData.filter((item) =>
      item.name.toLowerCase().includes(searchTerm)
    );
  }

  goToCard(item: any) {
    document.getElementById('setup_data')?.scrollIntoView({ behavior: "smooth" });
    this.router.navigate([item.link]);
  }
}
