export interface User{
  id_user?: number;
  nom: string;
  prenom: string;
  email: string;
  password?: string;
  date_naissance?: string| null;
  numero_telephone?: string| null;
}
export interface LoggedUser {
  id_user: number;
  nom: string;
  prenom: string;
  email: string;
  token: string; // Jeton JWT pour l'authentification
}