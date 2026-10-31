import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { map, Observable } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'frontend';
  isLoggedIn$: Observable<boolean>;
  constructor(private auth: AuthService){
    this.isLoggedIn$ = this.auth.currentUser$.pipe(
      map(user => !!user) // true si connecté
    );
  }
}
