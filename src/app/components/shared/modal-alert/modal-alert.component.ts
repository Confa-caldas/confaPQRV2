import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal-alert',
  templateUrl: './modal-alert.component.html',
  styleUrl: './modal-alert.component.scss',
})
export class ModalAlertComponent {
  @Input() requestCreation = false;
  @Input() select = false;
  @Input() message = '';
  @Input() message2 = '';
  @Input() visible: boolean = false;
  @Input() informative: boolean = false;
  @Input() severity = '';
  /** Agranda el mensaje (18 px en vez de 12). Por defecto queda como siempre. */
  @Input() textoGrande = false;
  @Output() setRta = new EventEmitter<boolean>();

  showDialog() {
    this.visible = true;
  }

  closeDialog(value: boolean) {
    this.setRta.emit(value);
    this.visible = false;
  }
}
