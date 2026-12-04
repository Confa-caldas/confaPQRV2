import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ConsultaRegistroEmpresasComponent } from './consulta-registro-empresas.component';

const routes: Routes = [{ path: '', component: ConsultaRegistroEmpresasComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ConsultaRegistroEmpresasRoutingModule {}
