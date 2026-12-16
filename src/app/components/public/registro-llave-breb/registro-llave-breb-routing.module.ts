import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RegistroLlaveBrebComponent } from './registro-llave-breb.component';

const routes: Routes = [{ path: '', component: RegistroLlaveBrebComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RegistroLlaveBrebRoutingModule {}
