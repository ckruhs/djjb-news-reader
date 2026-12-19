import { Component, ChangeDetectionStrategy } from '@angular/core';


@Component({
  selector: 'ck-spinner',
  templateUrl: './spinner.component.html',
  styleUrls: ['./spinner.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: []
})
export class SpinnerComponent {
  constructor() { }
}
