import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { KeyFilterModule } from 'primeng/keyfilter';
import { MultiSelectModule } from 'primeng/multiselect';
import { PaginatorModule } from 'primeng/paginator';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ConsultaRegistroLlaveBrebRoutingModule } from './consulta-registro-llave-breb-routing.module';
import { ConsultaRegistroLlaveBrebComponent } from './consulta-registro-llave-breb.component';

@NgModule({
  declarations: [ConsultaRegistroLlaveBrebComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ConsultaRegistroLlaveBrebRoutingModule,
    ButtonModule,
    CalendarModule,
    InputTextModule,
    KeyFilterModule,
    MultiSelectModule,
    PaginatorModule,
    TableModule,
    ToastModule,
    TooltipModule,
  ],
})
export class ConsultaRegistroLlaveBrebModule {}
