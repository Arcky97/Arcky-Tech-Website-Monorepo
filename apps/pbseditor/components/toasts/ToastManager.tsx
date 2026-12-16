import { useToasts } from "@/providers/ToastProvider";
import { AnimatePresence } from "framer-motion";
import ToastCard from "./ToastCard";

export default function ToastManager() {
  const { messages, removeMessage, updateMessage } = useToasts();

  const visible = messages.slice(0, 3);
  console.log(visible);

  return (
    <div className="fixed bottom-18 right-4 flex flex-col gap-3 z-9999 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {visible.map(msg => (
          <ToastCard
            key={msg.id}
            message={msg}
            removeMessage={removeMessage}
            updateMessage={updateMessage}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}