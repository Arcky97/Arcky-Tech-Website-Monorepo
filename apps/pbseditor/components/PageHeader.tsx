import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { EditorHeader } from "@/types/editor/editor.type";
import { resources } from "@/types/resources";
import { useT } from "next-i18next/client";
import { ColorButton } from "ui";

interface PageHeaderProps {
  header: EditorHeader
}

export default function PageHeader({header}: PageHeaderProps) {
  const { openConfigModal } = usePBSConfig();
  const { t: tCommon } = useT("common");
  const { t: tButtons } = useT("buttons");

  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;

  const { t: tHeader } = useT(headerKey);

  return (
    <div className="flex justify-between items-center mb-2">
      <div className="flex-1">
        <h1 className="head1">{tCommon('header', {
          name: tHeader('header.plural')})}</h1>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <ColorButton
          text={tButtons('wiki')}
          color="green-700"
          extraClass="min-w-22"
        />
        <ColorButton
          text={tButtons('settings')}
          color="green-700"
          extraClass="min-w-22"
          action={openConfigModal}
        />
      </div>
    </div>
  )
}