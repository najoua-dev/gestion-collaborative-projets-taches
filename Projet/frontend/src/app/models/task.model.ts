export interface Task {
  id_tache?: number;
  id_user?: number; 
  id_projet: number;
  titre: string;
  description: string;
  statut: 'A faire' | 'En cours' | 'Terminé';
}