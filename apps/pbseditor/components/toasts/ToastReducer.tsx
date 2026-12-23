import { ToastMessage } from "@/types/toasts.type";

type ToastAction =
| { type: "ADD_TOAST"; payload: ToastMessage }
| { type: "REMOVE_TOAST"; payload: { id: string } }
| { type: "UPDATE_TOAST"; payload: { id: string; changes: Partial<ToastMessage> } }
| { type: "CLEAR_ENTRY"; payload: { entryUid: string } }
| { type: "CLEAR_EXCEPT"; payload: { entryUid: string } }
| { type: "CLEAR_ALL" };

export function toastReducer(state: ToastMessage[], action: ToastAction): ToastMessage[] {
  switch(action.type) {
    case "ADD_TOAST":
      return [...state, action.payload];
    
    case "REMOVE_TOAST": {
      const next = state.filter(t => t.id !== action.payload.id);
      return next.length === state.length ? state : next;
    }

    case "UPDATE_TOAST": {
      if (!state.some(t => t.id === action.payload.id)) {
        return state;
      }

      return state.map(t =>
        t.id === action.payload.id 
          ? { ...t, ...action.payload.changes }
          : t
      );
    }

    case "CLEAR_ENTRY": {
      const next = state.filter(
        t => !(t.scope === "entry" && t.entryUid === action.payload.entryUid)
      );
      return next.length === state.length ? state : next;
    }

    case "CLEAR_EXCEPT": {
      const next = state.filter(t => {
        if (t.scope === "global") return true;
        return t.entryUid === action.payload.entryUid;
      });
      return next.length === state.length ? state : next;
    }

    case "CLEAR_ALL":
      return state.length === 0 ? state : [];

    default:
      return state;
  };
};