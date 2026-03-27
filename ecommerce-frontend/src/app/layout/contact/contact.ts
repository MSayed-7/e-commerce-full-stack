import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-contact',
  imports: [CommonModule, FormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  onSubmit(form: NgForm) {
    if (form.valid) {
      console.log('بيانات الرسالة:', form.value);
      alert('شكراً لتواصلك معنا! سنرد عليك في أقرب وقت.');
      form.reset();
    }
  }
}
