import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sidebar" *ngIf="user">
      <div class="user-info">
        <h3>{{ user.prenom }} {{ user.nom }}</h3>
        <p>Email : {{ user.email }}</p>
        <p>Téléphone : {{ user.numero_telephone || 'Non renseigné' }}</p>
      </div>
      <button (click)="logout()" class="btn-logout">Se déconnecter</button>
    </div>
  `,
  styles: [`
    .sidebar {
      width: 250px;
      padding: 20px;
      background: #f4f4f4;
      height: 100vh;
      position: fixed;
      top: 0;
      left: 0;
      box-shadow: 2px 0 5px rgba(0,0,0,0.1);
    }
    .user-info { margin-bottom: 20px; }
    .btn-logout { width: 100%; padding: 10px; background: #d9534f; color: white; border: none; cursor: pointer; }
  `]
})
export class SidebarComponent implements OnInit {
  user: any;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(u => this.user = u);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
