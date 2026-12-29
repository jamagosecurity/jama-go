import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Mirrors Common/PasswordRules on the API, reported per-rule so the user sees
 * exactly what is missing rather than one combined "invalid password".
 *
 * Blank passes: on an edit form a blank password means "leave it alone", and
 * Validators.required is what makes it mandatory on create.
 */
export function strongPassword(control: AbstractControl): ValidationErrors | null {
  const value = (control.value as string) ?? '';
  if (!value) return null;

  const failures: string[] = [];
  if (value.length < 8) failures.push('at least 8 characters');
  if (!/[A-Z]/.test(value)) failures.push('an uppercase letter');
  if (!/[a-z]/.test(value)) failures.push('a lowercase letter');
  if (!/[0-9]/.test(value)) failures.push('a number');

  return failures.length ? { weakPassword: failures } : null;
}

/**
 * Group validator: a field and its confirmation must agree. Reports on the
 * group rather than the confirmation control so that clearing either box
 * re-evaluates it.
 *
 * Passes while the confirmation is still empty — the user is mid-type, and
 * Validators.required is what makes it mandatory.
 */
export function fieldsMatch(field: string, confirmation: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const value = group.get(field)?.value;
    const confirm = group.get(confirmation)?.value;
    return !confirm || value === confirm ? null : { fieldsMismatch: true };
  };
}

/** Group validator: two fields must NOT hold the same value. */
export function fieldsDiffer(field: string, other: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(field)?.value;
    const b = group.get(other)?.value;
    return !a || !b || a !== b ? null : { fieldsIdentical: true };
  };
}

/**
 * Errors appear once a field has been touched or edited, never while it is
 * still being typed into for the first time — otherwise every empty required
 * field shouts at the user before they have reached it.
 */
export function shouldShowError(control: AbstractControl | null | undefined): boolean {
  return !!control && control.invalid && (control.touched || control.dirty);
}

/**
 * Turns Angular's error object into a sentence. Kept in one place so the same
 * failure reads identically on every form — "Email is required." on the staff
 * editor and something else on the VIP editor was the sort of drift that made
 * these screens feel like different products.
 */
export function fieldErrorMessage(
  control: AbstractControl | null | undefined,
  label: string,
): string {
  const errors = control?.errors;
  if (!errors) return '';

  if (errors['required']) return `${label} is required.`;
  if (errors['email']) return 'Enter a valid email address.';
  if (errors['minlength']) {
    return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
  }
  if (errors['maxlength']) {
    return `${label} must be ${errors['maxlength'].requiredLength} characters or fewer.`;
  }
  if (errors['min']) return `${label} must be ${errors['min'].min} or more.`;
  if (errors['max']) return `${label} must be ${errors['max'].max} or less.`;
  if (errors['weakPassword']) {
    return `Password needs ${(errors['weakPassword'] as string[]).join(', ')}.`;
  }
  return `${label} is not valid.`;
}


/**
 * Required, but a value made only of spaces counts as empty — Angular's own
 * `Validators.required` lets "   " through, and the API then rejects it.
 */
export function notBlank(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'string' && control.value.trim().length === 0 ? { required: true } : null;
}

/** At least `min` characters once the spaces at either end are ignored. */
export function minTrimmed(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = typeof control.value === 'string' ? control.value.trim() : '';
    return value.length > 0 && value.length < min ? { minlength: { requiredLength: min, actualLength: value.length } } : null;
  };
}

/**
 * A phone number a person could actually dial: an optional leading +, then digits
 * with spaces, dashes or brackets between them, 6–15 digits in all (the E.164 limit).
 * Empty passes — pair it with `notBlank` when the field is required.
 */
export const PHONE_RULE = /^\+?[0-9\s\-()]+$/;
export function phoneNumber(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value.trim() : '';
  if (!value) return null;
  const digits = value.replace(/\D/g, '').length;
  return PHONE_RULE.test(value) && digits >= 6 && digits <= 15 ? null : { phone: true };
}

/**
 * Coordinates are held as text rather than <input type="number"> so a pasted
 * "25.286106, 51.534817" can be split across the two fields instead of being
 * silently discarded by the browser, and so a scroll wheel over a focused field
 * cannot quietly move a site.
 */
export function coordinate(limit: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const value = control.value.trim();
    if (!value) return null;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return { coordinate: true };
    return Math.abs(parsed) <= limit ? null : { coordinateRange: limit };
  };
}

/**
 * Group rules, mirroring SiteCoordinates on the API: a pin is either complete or
 * absent, and it is never (0, 0). Both are caught here so the admin is told
 * which box is wrong instead of getting a 400 back — and so a rejected pin is
 * never quietly dropped from an otherwise successful save.
 */
export function sitePin(group: AbstractControl): ValidationErrors | null {
  const latitude = String(group.get('latitude')?.value ?? '').trim();
  const longitude = String(group.get('longitude')?.value ?? '').trim();
  if (!latitude !== !longitude) return { coordinatePair: latitude ? 'longitude' : 'latitude' };
  if (latitude && longitude && Number(latitude) === 0 && Number(longitude) === 0) {
    return { nullIsland: true };
  }
  return null;
}
