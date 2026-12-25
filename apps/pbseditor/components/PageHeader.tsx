import { useToastError } from "@/hooks/useToastError";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { EditorHeader } from "@/types/editor/editor.type";
import { resources } from "@/types/resources";
import { useT } from "next-i18next/client";
import { ChangeEvent, useRef, useState } from "react";
import { ColorButton } from "ui";
import ActionMenu, { ActionMenuItem } from "./actionMenu";

interface PageHeaderProps {
  header: EditorHeader;

  showUploadControls?: boolean;
  hasAvailableFiles?: boolean;
  onUploadFiles?: (files: FileList) => Promise<unknown>;
  onClearWorkspace?: () => Promise<unknown>;
}

export default function PageHeader({
  header,
  showUploadControls = false,
  hasAvailableFiles = false,
  onUploadFiles,
  onClearWorkspace
}: PageHeaderProps) {
  const { openConfigModal } = usePBSConfig();
  const { t: tCommon } = useT("common");
  const { t: tButtons } = useT("buttons");
  const { handleError } = useToastError();

  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;
  const { t: tHeader } = useT(headerKey);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  
  const handleUploadChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.currentTarget.files;

    if (!selectedFiles?.length || !onUploadFiles) return;

    setIsUploading(true);

    try {
      await onUploadFiles(selectedFiles);
    } catch (error) {
      handleError(error);
    } finally {
      setIsUploading(false);
      event.currentTarget.value = "";
    }
  };

  const handleClearWorkspace = async () => {
    if (!onClearWorkspace) return;

    const confirmed = window.confirm(
      "This will permanently delete every uploaded PBS file across all editors, not just this page. Continue?"
    );

    if (!confirmed) return;

    setIsClearing(true);

    try {
      await onClearWorkspace();
    } catch (error) {
      handleError(error);
    } finally {
      setIsClearing(false);
    }
  };

  const actionItems: ActionMenuItem[] = [
    ...(showUploadControls
      ? [
          {
            key: "upload",
            label: isUploading ? "Uploading..." : "Upload",
            action: () => uploadInputRef.current?.click(),
            disabled: isUploading,
            color: "blue-700"
          },
          {
            key: "clearUpload",
            label: tButtons('clearUpload'),
            action: handleClearWorkspace,
            disabled: isClearing || !hasAvailableFiles,
            color: "red-800"
          }
        ]
      : []),
    {
      key: "wiki",
      label: tButtons('wiki'),
      color: "green-700"
    },
    {
      key: "settings",
      label: tButtons('settings'),
      action: openConfigModal,
      color: "green-700"
    }
  ];

  return (
    <div className="flex justify-between items-center mb-2">
      <div className="flex-1">
        <h1 className="head1">{tCommon('header', {
          name: tHeader('header.plural')})}</h1>
      </div>
      <div className="hidden xl:flex gap-2">
        {showUploadControls && (
          <>
            <ColorButton
              text={isUploading ? "Uploading..." : "Upload"}
              color="blue-700"
              disabled={isUploading}
              action={() => uploadInputRef.current?.click()}
              extraClass="min-w-22"
            />
            <ColorButton
              text={tButtons('clearUpload')}
              color="red-800"
              action={handleClearWorkspace}
              disabled={isClearing || !hasAvailableFiles}
              extraClass="min-w-22"
            />
          </>
        )}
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
      <div className="xl:hidden">
        <ActionMenu triggerLabel={tButtons('actions')} items={actionItems}/>
      </div>
      <input
        ref={uploadInputRef}
        type="file"
        accept=".txt"
        multiple
        className="hidden"
        onChange={handleUploadChange}
      />
    </div>
  )
}