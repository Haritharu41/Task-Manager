import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'app-delete-confirmation-modal',
  templateUrl: './delete-confirmation-modal.component.html',
  styleUrls: ['./delete-confirmation-modal.component.css']
})
export class DeleteConfirmationModalComponent {
  @Input() open = false;
  @Input() itemName = '';
  @Input() itemType = 'item';
  @Input() busy = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.busy) {
      this.cancelled.emit();
    }
  }

  confirm(): void {
    if (!this.busy) {
      this.confirmed.emit();
    }
  }

  cancel(): void {
    if (!this.busy) {
      this.cancelled.emit();
    }
  }
}
