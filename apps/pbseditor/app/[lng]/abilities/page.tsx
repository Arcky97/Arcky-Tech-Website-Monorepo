"use client";
import EditorPage from "@/components/EditorPage";
import PageFooter from "@/components/pageFooter";
import PageHeader from "@/components/PageHeader";
import EntryTabs from "@/components/tabMenu/EntryTabs";
import { useEditorController } from "@/hooks/editor/useEditorController";
import { useToastError } from "@/hooks/useToastError";
import { blankAbility } from "@/lib/blankEntries/abilityEntry.blank";
import parseAbilitiesFile from "@/lib/parsers/abilitiesFile.parser";
import stringifyAbilitiesObject from "@/lib/stringifiers/abilitiesObject.stringifier";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { useT } from "next-i18next/client";
import { ChangeEvent, useRef, useState } from "react";
import { ColorButton, LabelAndTooltip } from "ui";
import InputSingleSelect from "ui/src/components/InputSingleSelect";
import InputText from "ui/src/components/InputText";

const ABILITY_CONFIG_KEYS = ["abilityFlags"] as const;

export default function Abilites() {
  const { config } = usePBSConfig();
  const { t: tAbilities } = useT('abilities');
  const { t: tCommon } = useT('common');
  const header = { singular: "Ability", plural: "Abilites "};

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const { handleError } = useToastError();
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.currentTarget.files;

    if (!selectedFiles?.length) return;

    setIsUploading(true);

    try {
      await controller.uploadFiles(selectedFiles);
    } catch (error) {
      handleError(error);
    } finally {
      setIsUploading(false);
      event.currentTarget.value = "";
    }
  };

  const controller = useEditorController({
    pbsType: "abilities",
    header,
    parser: parseAbilitiesFile,
    stringifier: stringifyAbilitiesObject,
    configKeys: ABILITY_CONFIG_KEYS,
    blankEntry: blankAbility
  })

  const hasAvailableFiles = controller.files.length > 0;

  const showFileDropdown = 
    config.project.fileAccess || hasAvailableFiles;

  const showUploadButton =
    !config.project.fileAccess;
  
  console.log(controller.files);

  return (
    <EditorPage
      header={
        <PageHeader 
          header={header}
        />
      }
      tabs={
        <EntryTabs
          header={header}
          activeEntries={controller.activeEntries}
          activeUid={controller.activeUid}
          allEntries={controller.allEntries}
          blankEntry={blankAbility}
          setActiveEntries={controller.setActiveEntries}
          setActiveUid={controller.setActiveUid}
          createNewEntry={controller.createNewEntry}
          isEntryDirty={controller.isEntryDirty}
        />
      }
      footer={
        <PageFooter />
      }
    >
      <>
        <LabelAndTooltip
          label={[tCommon('file.label', { name: tAbilities('header.name')})]}
          infoData={[tCommon('file.info', { plural: tAbilities('header.plural')})]}
        />
        {showFileDropdown && (
          <InputSingleSelect
            width="w-full sm:w-63"
            initValue={controller.files[0] ?? ""}
            handleChange={(option) => {
              if (!option) return;
              controller.editorActions.onFileChange(option.value);
            }}
            options={controller.files.map(file => ({
              value: file,
              label: file
            }))}
            placeholder={tCommon('file.placeholder')}
            isDisabled={controller.files.length <= 1}
          />
        )}
        {showUploadButton && (
          <ColorButton
            text={isUploading ? "Uploading..." : "Upload"}
            color="blue-700"
            disabled={isUploading}
            action={() => uploadInputRef.current?.click()}
            extraClass="shrink-0 lg:min-w-22 w-full lg:w-auto"
          />
        )}
        <input
          ref={uploadInputRef}
          type="file"
          accept=".txt"
          multiple
          className="hidden"
          onChange={handleUpload}
        />
      </>
    </EditorPage>
  )
}