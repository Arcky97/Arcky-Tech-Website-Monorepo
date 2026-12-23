"use client";
import EntryTabs from "@/components/tabMenu/EntryTabs";
import { useEditorController } from "@/hooks/editor/useEditorController";
import { blankAbility } from "@/lib/blankEntries/abilityEntry.blank";
import parseAbilitiesFile from "@/lib/parsers/abilitiesFile.parser";
import stringifyAbilitiesObject from "@/lib/stringifiers/abilitiesObject.stringifier";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { useT } from "next-i18next/client";
import { ColorButton, LabelAndTooltip } from "ui";
import InputSingleSelect from "ui/src/components/InputSingleSelect";

const ABILITY_CONFIG_KEYS = ["abilityFlags"] as const;

export default function Abilites() {
  const { openConfigModal } = usePBSConfig();
  const { t: tAbilities } = useT('abilities');
  const { t: tCommon } = useT('common');
  const { t: tButtons } = useT('buttons');

  const controller = useEditorController({
    pbsType: "abilities",
    header: { singular: "Ability", plural: "Abilities" },
    parser: parseAbilitiesFile,
    stringifier: stringifyAbilitiesObject,
    configKeys: ABILITY_CONFIG_KEYS,
    blankEntry: blankAbility
  })
  
  return (
    <div className="px-3">
      <EntryTabs
        header={{ 
          singular: "ability", 
          plural: "abilities"
        }}
        activeEntries={controller.activeEntries}
        activeUid={controller.activeUid}
        allEntries={controller.allEntries}
        blankEntry={blankAbility}
        setActiveEntries={controller.setActiveEntries}
        setActiveUid={controller.setActiveUid}
        createNewEntry={controller.createNewEntry}
        isEntryDirty={controller.isEntryDirty}
      />
      <div className="flex justify-between items-center mb-2">
        <div className="flex-1">
          <h1 className="head1">{tCommon('header', { name: tAbilities('header.plural')})}</h1>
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
      <div>
        <LabelAndTooltip
          label={[tCommon('file.label', { name: tAbilities('header.name')})]}
          infoData={[tCommon('file.info', { plural: tAbilities('header.plural')})]}
        />
        <InputSingleSelect
          width="w-full sm:w-63"
          initValue={"abilities.txt"}
          handleChange={() => ""}
          options={[{ value: "abilities.txt", label: "abilities.txt"}]}
          placeholder={tCommon('file.placeholder')}
          isDisabled={false}
        />
      </div>
    </div>
  )
}