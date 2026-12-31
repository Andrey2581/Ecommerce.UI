import { Validators } from '@angular/forms';

// Mesmas regras da Authentication.API para uma senha nova.
export const PASSWORD_VALIDATORS = [
  Validators.required,
  Validators.pattern(/\S/),
  Validators.minLength(8),
  Validators.maxLength(128),
];
