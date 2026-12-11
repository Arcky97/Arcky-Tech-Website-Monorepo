import { ColorButton } from "ui";

type DeleteConfirmProps = {
  isVisible: boolean;
  onConfirm: () => void;
  onCloseOrCancel: () => void;

}

export default function DeleteConfirm({ isVisible, onConfirm, onCloseOrCancel }: DeleteConfirmProps) {
  return (
    <div
      className={`modal-overlay ${
        isVisible ? "show" : "hide"
      }`}
      onClick={onCloseOrCancel}
    >
      <div 
        className={`modal-content ${
          isVisible ? "show" : "hide"
        } max-w-[95%]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h1 className="modal-title">
              Confirm Deletion
            </h1>
          </div>
          <ColorButton
            color="red-800"
            text="Close"
            action={onCloseOrCancel}
          />
        </div>
        <div className="modal-body px-2">
          <h2 className="text-xl font-semibold text-white">Are you sure you want to delete this item?</h2>
          <p>This action cannot be undone once confirmed</p>
        </div>
        <div className="flex justify-center space-x-4">
          <ColorButton
            color="blue-800"
            text="Confirm"
            action={onConfirm}
          />
          <ColorButton
            color="red-800"
            text="Cancel"
            action={onCloseOrCancel}
          />
        </div>
      </div>
    </div>
  )
}