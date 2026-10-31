import { Component } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { CustomValidators } from '../../core/validators/custom-validators';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'] 
})
export class RegisterComponent {

  form;
  successMessage = '';
  errorMessage = '';

  constructor(private fb: FormBuilder, private auth: AuthService) {

    this.form = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['', Validators.required],
      date_naissance: [''],
      numero_telephone: ['']
    }, {
      validators: CustomValidators.match('password', 'confirmPassword')
    });
  }

  submit() {
    if (this.form.invalid) return;

    const { confirmPassword, ...data } = this.form.value;

    this.auth.register(data).subscribe({
      next: () => {
        this.successMessage = "Inscription réussie";
        this.errorMessage = "";
        this.form.reset();
      },
      error: err => {
        this.errorMessage = err.error?.message || "Erreur lors de l'inscription";
        this.successMessage = "";
      }
    });
  }
}
