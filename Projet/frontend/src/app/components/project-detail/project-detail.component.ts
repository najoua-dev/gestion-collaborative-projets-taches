import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DashboardService } from '../../services/dashboard-service.service';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../sidebar/sidebar.component';


@Component({
  selector: 'app-project-detail',
  templateUrl: './project-detail.component.html',
  standalone: true, 
  imports: [CommonModule, SidebarComponent],
  styleUrls: ['./project-detail.component.css']
})
export class ProjectDetailComponent implements OnInit {
  projet: any;
  currentUser: any;

  constructor(
    private route: ActivatedRoute,
    private dashboardService: DashboardService,
    private router: Router
  ) {}

  ngOnInit() {
    this.currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    const projetId = +this.route.snapshot.paramMap.get('id')!;
    this.loadProject(projetId);
  }

  loadProject(id: number) {
    this.dashboardService.getProjetsForUser().subscribe({
      next: (projects) => {
        this.projet = projects.find((p: any) => p.id_projet === id);
      },
      error: (err) => console.error(err)
    });
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }
}
