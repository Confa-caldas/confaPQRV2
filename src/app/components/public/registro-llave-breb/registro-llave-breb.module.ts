import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { KeyFilterModule } from 'primeng/keyfilter';
import { RegistroLlaveBrebRoutingModule } from './registro-llave-breb-routing.module';
import { RegistroLlaveBrebComponent } from './registro-llave-breb.component';

@NgModule({
  declarations: [RegistroLlaveBrebComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RegistroLlaveBrebRoutingModule,
    ButtonModule,
    DropdownModule,
    InputTextModule,
    KeyFilterModule,
  ],
})
export class RegistroLlaveBrebModule {}
