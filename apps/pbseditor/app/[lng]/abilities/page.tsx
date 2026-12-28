"use client";
import EditorPage from "@/components/EditorPage";
import PageFooter from "@/components/pageFooter";
import PageHeader from "@/components/PageHeader";
import EntryTabs from "@/components/tabMenu/EntryTabs";
import { useEditorController } from "@/hooks/editor/useEditorController";
import { useEditorDeepLink } from "@/hooks/useEditorDeepLink";
import { blankAbility } from "@/lib/blankEntries/abilityEntry.blank";
import parseAbilitiesFile from "@/lib/parsers/abilitiesFile.parser";
import stringifyAbilitiesObject from "@/lib/stringifiers/abilitiesObject.stringifier";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { useT } from "next-i18next/client";
import { ColorButton, LabelAndTooltip } from "ui";
import InputSingleSelect from "ui/src/components/InputSingleSelect";
import { AnimatePresence, motion } from "framer-motion";
import InputText from "ui/src/components/InputText";
import { abilityConfig } from "@/config/tsv/abilityConfig";

const ABILITY_CONFIG_KEYS = ["abilityFlags"] as const;

export default function Abilites() {
  const { config } = usePBSConfig();
  const { t: tAbilities } = useT('abilities');
  const { t: tCommon } = useT('common');
  const { t: tButtons } = useT('buttons');
  const header = { singular: "Ability", plural: "Abilities "};

  const controller = useEditorController({
    pbsType: "abilities",
    header,
    parser: parseAbilitiesFile,
    stringifier: stringifyAbilitiesObject,
    configKeys: ABILITY_CONFIG_KEYS,
    blankEntry: blankAbility,
    importConfig: abilityConfig
  })

  useEditorDeepLink(controller);

  const hasAvailableFiles = controller.files.length > 0;
  const showFileDropdown = 
    config.project.fileAccess || hasAvailableFiles;
  const showUploadControls =
    !config.project.fileAccess;

  const activeAbility = controller.activeEntry;
  const activeFileAbilities = controller.allEntries.find(file => file.name === activeAbility?.file)
    ?.data.entries ?? [];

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
        {/* File Selector */}
        <motion.div layout
          initial={{ opacity: 0, translateX: -100 }}
          animate={{ opacity: 1, translateX: 0 }}
          exit={{ opacity: 0, translateX: -100 }}
          transition={{ layout: { duration: 0.3, ease: "easeInOut" }, duration: 0.3, ease: "easeInOut" }}
          className="content-group"
        >
          <LabelAndTooltip
            label={[tCommon('file.label', { name: tAbilities('header.name')})]}
            infoData={[tCommon('file.info', { plural: tAbilities('header.plural')})]}
          />
          {showFileDropdown && (
            <InputSingleSelect
              width="w-full sm:w-63"
              initValue={activeAbility?.file ?? ""}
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
        </motion.div>
        {/* Ability Selector */}
        <AnimatePresence mode="popLayout">
          {typeof activeAbility?.data?.lines?.id === "number" && (
            <motion.div
              initial={{ opacity: 0, translateX: -100 }}
              animate={{ opacity: 1, translateX: 0 }}
              exit={{ opacity: 0, translateX: -100 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="content-group"
            >
              <LabelAndTooltip
                label={[tCommon('select.label', { name: tAbilities('header.name')})]}
                infoData={[tCommon('select.info', { name: tAbilities('header.name')})]}
              />
              <div className="sm:flex gap-4">
                <InputSingleSelect
                  width="w-full sm:w-63"
                  initValue={activeAbility?.selectedId}
                  handleChange={(option) => controller.editorActions.onSelectChange(option?.value ?? "")}
                  options={activeFileAbilities.map(a => ({ value: a.id, label: a.id }))}
                  placeholder="Select Ability"
                  isDisabled={!controller.entryState.new || activeFileAbilities.length <= 1}
                />
                <ColorButton
                  color="blue-600"
                  text={tButtons('new')}
                  action={controller.editorActions.onNew}
                  extraClass="min-w-full sm:min-w-22"
                  disabled={!controller.entryState.new}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {activeAbility?.data && (
          <motion.div
            initial={{ opacity: 0, translateX: -100 }}
            animate={{ opacity: 1, translateX: 0 }}
            exit={{ opacity: 0, translateX: -100 }}
            transition={{ layout: { duration: 0.3, ease: "easeInOut" }, duration: 0.3, ease: "easeInOut" }}
          >
            {/* ID */}
            <motion.div layout className="content-group">
              <LabelAndTooltip
                label={[tAbilities('id.label')]}
                infoData={[tAbilities('id.info')]}
              />
              <InputText
                value={activeAbility.data.id.toUpperCase().trim()}
                placeholder={activeFileAbilities[0]?.id || "STENCH"}
                handleChange={(value) => controller.editorActions.onFieldChange("id", value.toUpperCase().replace(/ /g, ""))}
                width={25}
              />
            </motion.div>
          </motion.div>
        )}
      </>
    </EditorPage>
  )
}