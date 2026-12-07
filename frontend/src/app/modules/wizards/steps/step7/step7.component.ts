import { Component } from '@angular/core';

@Component({
  selector: 'app-step7',
  templateUrl: './step7.component.html',
})
export class Step7Component {
  constructor() { }

  ngOnDestroy(){
    localStorage.removeItem('getAddressList')
  }
}
