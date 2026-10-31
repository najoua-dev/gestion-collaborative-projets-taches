import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { DashboardService } from '../../services/dashboard-service.service';
import { AuthService } from '../../services/auth.service';
import { CustomValidators } from '../../core/validators/custom-validators';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SidebarComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  projets: any[] = [];
  currentUser: any;
  showProjectForm = false;
  projectForm: FormGroup;
  private userSub!: Subscription;
  showTaskFormForProject: number | null = null;
  taskForm: FormGroup;


  constructor(
    private fb: FormBuilder,
    private dashboardService: DashboardService,
    private authService: AuthService,
    private router: Router
  ) {
    // Initialisation du formulaire réactif
    this.projectForm = this.fb.group({
  titre: ['', [Validators.required, Validators.minLength(3)]],
  description: [''],
  delai: ['', [Validators.required, CustomValidators.futureDate]] 
});
this.taskForm = this.fb.group({
  titre: ['', Validators.required],
  description: ['']
});

  }

  ngOnInit() {
    // On récupère l'utilisateur connecté via le service Auth
    this.userSub = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.loadProjects();
      }
    });
  }

  ngOnDestroy() {
    if (this.userSub) this.userSub.unsubscribe();
  }

  loadProjects() {
    this.dashboardService.getProjetsForUser().subscribe({
      next: (data) => this.projets = data,
      error: (err) => console.error("Erreur chargement projets", err)
    });
  }

  // --- Gestion des Projets ---

  onSubmitProject() {
    if (this.projectForm.valid) {
      const nouveauProjet = {
        ...this.projectForm.value,
        id_createur: this.currentUser.id_user,
        statut: 'A faire',
        date_creation: new Date().toISOString()
      };

      this.dashboardService.createProject(nouveauProjet).subscribe({
        next: () => {
          alert("Projet créé !");
          this.showProjectForm = false;
          this.projectForm.reset();
          this.loadProjects();
        },
        error: (err) => alert("Erreur : " + err.error?.message)
      });
    }
  }

  cancelCreation() {
    this.showProjectForm = false;
    this.projectForm.reset();
  }

  // --- Logique Métier ---

  getAvancement(projet: any): number {
    if (!projet.taches || projet.taches.length === 0) return 0;
    const done = projet.taches.filter((t: any) => t.statut === 'Terminé').length;
    return Math.round((done / projet.taches.length) * 100);
  }

  getTachesSorted(projet: any) {
    if (!projet.taches) return [];
    return [...projet.taches].sort((a: any, b: any) => {
      if (a.id_user === this.currentUser?.id_user && a.statut !== 'Terminé') return -1;
      return 0;
    });
  }

  getUserName(userId: number): string {
    // Recherche dans la liste globale des utilisateurs (si chargée dans le service)
    const user = this.dashboardService.users?.find(u => u.id_user === userId);
    return user ? `${user.prenom} ${user.nom}` : 'Assigné';
  }

  // --- Actions Tâches ---

 openTaskForm(projectId: number) {
  this.showTaskFormForProject = projectId;
  this.taskForm.reset();
}

submitTask(projectId: number) {
  if (this.taskForm.invalid) return;

  this.dashboardService.createTask({
    ...this.taskForm.value,
    id_projet: projectId,
    statut: 'A faire'
  }).subscribe({
    next: (newTask: any) => {
      const projet = this.projets.find(p => p.id_projet === projectId);
      if (projet) {
        projet.taches.push(newTask);

        // si le projet était terminé → passer en cours visuellement
        if (projet.statut === 'Terminé') {
          projet.statut = 'En cours';
        }
      }

      this.showTaskFormForProject = null;
    },
    error: err => console.error(err)
  });
}


cancelTaskCreation() {
  this.showTaskFormForProject = null;
}

  
  
 assignTache(tache: any, projet: any) {
  if (!tache.tempSelectedUser) return;

  this.dashboardService.assignTask(tache.id_tache, tache.tempSelectedUser)
    .subscribe({
      next: (updatedTask: any) => {

        // On remplace les données locales par celles du backend
        tache.id_user = updatedTask.id_user;
        tache.nom = updatedTask.nom;
        tache.prenom = updatedTask.prenom;

        tache.tempSelectedUser = null;
      },
      error: err => console.error("Erreur assignation", err)
    });
}


markAsDone(tache: any, projet: any) {
  if (tache.statut === 'Terminé') return;

  this.dashboardService.markTaskDone(tache.id_tache).subscribe({
    next: (res: any) => {
      // Mettre à jour la tâche localement
      tache.statut = 'Terminé';

      // Mettre à jour le pourcentage
      const avancement = this.getAvancement(projet);

      // Mettre à jour le statut du projet
      if (avancement === 100) projet.statut = 'Terminé';
      else if (avancement > 0) projet.statut = 'En cours';
      else projet.statut = 'A faire';
    },
    error: err => console.error("Erreur fin tâche", err)
  });
}


  // --- Utilitaires ---

  isFutureDate(date: string): boolean {
    if (!date) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(date) >= today;
  }

  viewDetails(projetId: number) {
    this.router.navigate(['/projets', projetId]);
  }

  addMember(projet: any) {
  const email = prompt("Email du collaborateur :");
  if (!email) return;

  this.dashboardService.addMember(projet.id_projet, email).subscribe({
    next: (res) => {
      alert("Membre ajouté !");
      this.loadProjects(); // recharge pour voir le nouveau membre
    },
    error: (err) => {
      alert(err.error.message);
    }
  });
}

unassignTache(tache: any) {
  this.dashboardService.unassignTask(tache.id_tache).subscribe({
    next: () => {
      tache.id_user = null;
      tache.nom = null;
      tache.prenom = null;
    },
    error: err => console.error("Erreur désassignation", err)
  });
}


  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
  editProject(projet: any) {
  const titre = prompt("Modifier le titre :", projet.titre);
  const description = prompt("Modifier la description :", projet.description);
  if (titre != null && description != null) {
    this.dashboardService.updateProject(projet.id_projet, { titre, description })
      .subscribe(() => this.loadProjects());
  }
}

deleteProject(projet: any) {
  if (confirm("Voulez-vous vraiment supprimer ce projet ?")) {
    this.dashboardService.deleteProject(projet.id_projet)
      .subscribe(() => this.loadProjects());
  }
}

deleteTask(tache: any, projet: any) {
  if (confirm("Voulez-vous supprimer cette tâche ?")) {
    this.dashboardService.deleteTask(tache.id_tache)
      .subscribe(() => this.loadProjects());
  }
}
canDeleteProject(projet: any): boolean {
  if (!projet.taches || projet.taches.length === 0) return true;

  const hasAssignedTasks = projet.taches.some((t: any) => t.id_user);
  const avancement = this.getAvancement(projet);

  return !hasAssignedTasks && avancement === 0;
}


}