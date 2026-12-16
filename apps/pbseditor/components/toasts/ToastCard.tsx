import { ToastMessage } from "@/types/toasts.type";
import { motion, useAnimationControls } from "framer-motion";
import { toastMap } from "./toast.config";
import { useEffect } from "react";
import { ColorButton } from "ui";
import { X } from "lucide-react";

interface ToastCardProps {
  message: ToastMessage;
  removeMessage: (id: string) => void;
  updateMessage: (id: string, changes: Partial<ToastMessage>) => void;
}

export default function ToastCard({ message, removeMessage, updateMessage }: ToastCardProps) {
  const { id, text, type, duration, canClose, pause, remaining, lastStart, buttons } = message;
  const controls = useAnimationControls();
  const { icon: Icon, title, border, bar } = toastMap[type];

  useEffect(() => {
    if (duration === null) return;

    if (!pause) {
      controls.start({
        width: "0%",
        transition: { duration: remaining / 1000, ease: "linear" }
      }).then(() => removeMessage(id));
    } else {
      controls.stop();
    }
  }, [pause, remaining, controls, duration, id, removeMessage]);

  const handleClose = () => {
    controls.stop();
    removeMessage(id);
  };

  const handleToastAction = (action: string) => {
    switch (action) {

    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      transition={{
        duration: 0.25,
        layout: {
          duration: 0.3, ease: "easeInOut"
        }
      }}
      onMouseEnter={() => updateMessage(id, { pause: true, remaining: remaining - (Date.now() - lastStart) })}
      onMouseLeave={() => updateMessage(id, { pause: false, lastStart: Date.now() })}
      className={`group pointer-events-auto w-72 px-3 py-2 rounded-lg border-b-3 flex gap-3 relative select-none ${border} bg-gray-800`}
    >
      {/* Icon */}
      <div className="pt-0.5 text-white/90">
        <Icon size={22}/>
      </div>

      {/* Content */}
      <div className="flex-1 pr-6">
        <div className="text-white font-semibold leading-tight">
          {title}
        </div>

        <div className="text-gray-300 text-sm">
          {text}
        </div>

        {buttons && (
          <div className="flex space-x-2 mt-3">
            {buttons.map(({ label, action, color }) => (
              <ColorButton
                key={label}
                color={color}
                text={label}
                padding="px-1.5 py-0"
                action={() => handleToastAction(action)}
              />
            ))}
          </div>
        )}

        {duration !== null && (
          <motion.div
            className={`h-1 ${bar} rounded-full mt-2`}
            initial={{ width: "100%" }}
            animate={controls}
          />
        )}
      </div>

      {/* Close button */}
      {canClose && (
        <button
          onClick={handleClose}
          className="absolute top-1.5 right-1.5 text-gray-300 group-hover:rotate-180- hover:rotate-360 transition-all duration-300 ease-in-out"
        >
          <X size={18}/>
        </button>
      )}
    </motion.div>
  )
}