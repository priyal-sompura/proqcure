export interface ModalConfig {
  modalTitle: string;
  modalTitleTwo?: string;
  modalDesc?: string;
  modalBodyClass?:any;
  dismissButtonLabel?: string;
  dynamicMaxWidth?: string;
  closeButtonLabel?: string;
  shouldClose?(): Promise<boolean> | boolean;
  shouldDismiss?(): Promise<boolean> | boolean;
  onClose?(): Promise<boolean> | boolean;
  onDismiss?(): Promise<boolean> | boolean;
  disableCloseButton?(): boolean;
  disableDismissButton?(): boolean;
  hideCloseButton?(): boolean;
  hideDismissButton?(): boolean;
}
