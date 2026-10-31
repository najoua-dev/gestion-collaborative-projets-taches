import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class CustomValidators {

  // Vérifie que deux champs correspondent (ex: password / confirmPassword)
  static match(controlName: string, matchingControlName: string): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const control = group.get(controlName);
      const matchingControl = group.get(matchingControlName);

      if (!control || !matchingControl) return null;

      return control.value === matchingControl.value
        ? null
        : { notMatching: true };
    };
  }

  // Vérifie que la date est aujourd'hui ou dans le futur
  static futureDate(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0); // ignore l'heure

    const inputDate = new Date(control.value);
    return inputDate >= today ? null : { pastDate: true };
  }

}
