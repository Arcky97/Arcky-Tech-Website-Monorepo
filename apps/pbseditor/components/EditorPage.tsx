import { ReactNode } from "react";

interface EditorPageProps {
  header: ReactNode,
  tabs?: ReactNode,
  children: ReactNode,
  footer: ReactNode
}

export default function EditorPage({
  header,
  tabs,
  children,
  footer
}: EditorPageProps) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="shrink-0 px-3">
        {header}
      </div>

      {tabs && (
        <div className="shrink-0 mb-4">
          {tabs}
        </div>
      )}

      <div className="min-h-0 flex-1 px-3">
        {children}
      </div>

      {footer && (
        <footer className="sticky bottom-0 z-20 w-full shrink-0">
          {footer}
        </footer>
      )}
    </div>
  );
}