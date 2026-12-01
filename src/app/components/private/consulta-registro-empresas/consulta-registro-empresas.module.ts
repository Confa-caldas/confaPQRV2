import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule } from 'primeng/paginator';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ConsultaRegistroEmpresasRoutingModule } from './consulta-registro-empresas-routing.module';
import { ConsultaRegistroEmpresasComponent } from './consulta-registro-empresas.component';

@NgModule({
  declarations: [ConsultaRegistroEmpresasComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ConsultaRegistroEmpresasRoutingModule,
    ButtonModule,
    DropdownModule,
    InputTextModule,
    PaginatorModule,
    TableModule,
    ToastModule,
  ],
})
export class ConsultaRegistroEmpresasModule {}
