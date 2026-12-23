import { toastReducer } from "@/components/toasts/ToastReducer";
import { ToastMessage, ToastPayload, ToastType } from "@/types/toasts.type";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef
} from "react";
import { v4 as uuid } from "uuid";

interface ToastContextValue {
  messages: ToastMessage[];

  showMessage: (payload: ToastPayload) => void;

  removeMessage: (id: string) => void;

  updateMessage: (
    id: string,
    changes: Partial<ToastMessage>
  ) => void;

  clearMessageForEntry: (entryUid: string) => void;

  clearMessageExcept: (entryUid: string) => void;

  clearPageMessages: () => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const isPersistentType = (type: ToastType) => type === "warning";

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, dispatch] = useReducer(toastReducer, []);
  const messageRef = useRef<ToastMessage[]>([]);

  useEffect(() => {
    messageRef.current = messages;
  }, [messages]);

  const removeMessage = useCallback((id: string) => {
    dispatch({ type: "REMOVE_TOAST", payload: { id } });
  }, []);

  const updateMessage = useCallback(
    (id: string, changes: Partial<ToastMessage>) => {
      dispatch({
        type: "UPDATE_TOAST",
        payload: { id, changes }
      });
    }, []
  );

  const showMessage = useCallback((payload: ToastPayload) => {
    const existing = payload.title
      ? messageRef.current.find(t => t.type === "update")
      : null;
    const timestamp = Date.now();

    if (existing) {
      updateMessage(existing.id, {
        title: payload.title,
        text: payload.message,
        type: payload.type,
        duration: payload.duration,
        remaining: payload.duration || 0,
        lastStart: timestamp,
        buttons: payload.buttons
      });
      return;
    }

    const scope = isPersistentType(payload.type) ? "entry" : "global";

    const toast: ToastMessage = {
      id: uuid(),
      title: payload.title,
      text: payload.message,
      type: payload.type,
      entryUid: payload.entryUid,
      scope,
      duration: payload.duration || null,
      canClose: payload.duration !== null || payload.canClose,
      remaining: payload.duration || 0,
      lastStart: timestamp,
      pause: false,
      buttons: payload.buttons
    };

    dispatch({
      type: "ADD_TOAST",
      payload: toast
    });
  }, [updateMessage]);

  const clearMessageForEntry = useCallback((entryUid: string) => {
    dispatch({
      type: "CLEAR_ENTRY",
      payload: { entryUid }
    });
  }, []);

  const clearMessageExcept = useCallback((entryUid: string) => {
    dispatch({
      type: "CLEAR_EXCEPT",
      payload: { entryUid }
    });
  }, []);

  const clearPageMessages = useCallback(() => {
    dispatch({
      type: "CLEAR_ALL"
    });
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      messages,
      showMessage,
      removeMessage,
      updateMessage,
      clearMessageForEntry,
      clearMessageExcept,
      clearPageMessages
    }),
    [
      messages,
      showMessage,
      removeMessage,
      updateMessage,
      clearMessageForEntry,
      clearMessageExcept,
      clearPageMessages
    ]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToasts() {
  const ctx = useContext(ToastContext);

  if (!ctx) {
    throw new Error("useToasts must be used inside ToastProvider");
  }

  return ctx;
}