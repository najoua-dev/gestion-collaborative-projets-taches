import { Observable } from "rxjs";
import { environment } from "../../environment/environment";
import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private API_URL = `${environment.API_URL}/api/projects`; 

  users: any[] = []; // Pour stocker temporairement les utilisateurs

  constructor(private http: HttpClient) {}

  // --- Projets ---
  getProjetsForUser(): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/with-tasks`);
  }

  createProject(data: any): Observable<any> {
    return this.http.post(this.API_URL, data);
  }

  addMember(projectId: number, email: string) {
  return this.http.post(`${environment.API_URL}/api/projects/${projectId}/members`, { email });
}


  // --- Tâches ---
  createTask(task: any) {
    return this.http.post(`${environment.API_URL}/api/tasks`, task);
  }

  markTaskDone(taskId: number): Observable<any> {
    return this.http.put(`${environment.API_URL}/api/tasks/${taskId}/complete`, {});
  }

  assignTask(taskId: number, userId: number): Observable<any> {
  return this.http.put(
    `${environment.API_URL}/api/tasks/${taskId}/assign`,
    { id_user: userId }   // IMPORTANT
  );
}

  unassignTask(taskId: number) {
  return this.http.put(
    `${environment.API_URL}/api/tasks/${taskId}/unassign`,
    {}
  );
}

updateProject(projectId: number, data: any) {
  return this.http.put(`${this.API_URL}/${projectId}`, data);
}

deleteProject(projectId: number) {
  return this.http.delete(`${this.API_URL}/${projectId}`);
}

deleteTask(taskId: number) {
  return this.http.delete(`${environment.API_URL}/api/tasks/${taskId}`);
}



}
