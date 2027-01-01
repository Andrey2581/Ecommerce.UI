import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { PRIVACY_LOCALE } from '../../locale/privacy.pt-br';

/** Pública: precisa descrever o que o sistema guarda de verdade, então mude junto quando isso mudar. */
@Component({
  selector: 'app-privacy',
  imports: [MatButtonModule, RouterLink],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss',
})
export class Privacy {
  protected readonly locale = PRIVACY_LOCALE;
}
