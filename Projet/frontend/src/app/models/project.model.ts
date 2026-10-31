export interface Project {
  id_projet?: number;
  id_createur: number;
  titre: string;
  description: string;
  date_creation: Date;
  statut: 'En cours' | 'Terminé' | 'A faire';
  delai: Date;
}