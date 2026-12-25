"use client";
import EditorPage from "@/components/EditorPage";
import PageFooter from "@/components/pageFooter";
import PageHeader from "@/components/PageHeader";
import EntryTabs from "@/components/tabMenu/EntryTabs";
import { useEditorController } from "@/hooks/editor/useEditorController";
import { blankAbility } from "@/lib/blankEntries/abilityEntry.blank";
import parseAbilitiesFile from "@/lib/parsers/abilitiesFile.parser";
import stringifyAbilitiesObject from "@/lib/stringifiers/abilitiesObject.stringifier";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { useT } from "next-i18next/client";
import { LabelAndTooltip } from "ui";
import InputSingleSelect from "ui/src/components/InputSingleSelect";

const ABILITY_CONFIG_KEYS = ["abilityFlags"] as const;

export default function Abilites() {
  const { config } = usePBSConfig();
  const { t: tAbilities } = useT('abilities');
  const { t: tCommon } = useT('common');
  const header = { singular: "Ability", plural: "Abilities "};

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
  const showUploadControls =
    !config.project.fileAccess;

  return (
    <EditorPage
      header={
        <PageHeader 
          header={header}
          showUploadControls={showUploadControls}
          hasAvailableFiles={hasAvailableFiles}
          onUploadFiles={controller.uploadFiles}
          onClearWorkspace={controller.clearWorkspace}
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
            initValue={controller.activeEntry?.file ?? ""}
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
      </>
    </EditorPage>
  )
}