import { Directive, HostListener } from '@angular/core';

@Directive({
  selector: '[OnlyInt]',
  standalone: true
})
export class OnlyIntDirective {

  constructor() { }

  @HostListener('keydown', ['$event'])
  preventNonInteger(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete'];
    const isDigit = /^[0-9]$/.test(event.key);

    if (!isDigit && !allowedKeys.includes(event.key)) {
      event.preventDefault();
    }
  }

}
