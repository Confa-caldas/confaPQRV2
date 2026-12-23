import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ConsultaRegistroLlaveBrebComponent } from './consulta-registro-llave-breb.component';

const routes: Routes = [{ path: '', component: ConsultaRegistroLlaveBrebComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ConsultaRegistroLlaveBrebRoutingModule {}
