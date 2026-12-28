"use client";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { useToasts } from "@/providers/ToastProvider";
import { clearProjectFolder, selectProjectFolder } from "@/services/pbsProjectService";
import { AnimatePresence, motion } from "framer-motion";
import { useT } from "next-i18next/client";
import { ColorButton, LabelAndTooltip, ToggleSwitch } from "ui";
import InputText from "ui/src/components/InputText";
import { useToastError } from "@/hooks/useToastError";
 
export default function ProjectSettings () {
  const { t: tSettings } = useT('settings');
  const { t: tButtons } = useT('buttons');
  const { i18n } = useT();
  const { config, updateProject } = usePBSConfig();
  const { showMessage } = useToasts();
  const { handleError } = useToastError();
  
  const handleSelectProjectFolder = async () => {
    try {
      const project = await selectProjectFolder(i18n.language, config.activeProjectId ?? undefined);

      project.toasts.forEach(showMessage);
      updateProject({
        pbsFolder: project.handle.name,
        fileAccess: true,
        plugins: project.plugins
      });

    } catch (error) {      
      handleError(error);
    }
  };

  const handleFileAccessToggle = async (value: boolean) => {
    if (!value) {
      try {
        await clearProjectFolder(config.activeProjectId ?? undefined);
      } catch (error) {
        handleError(error);
      }

      updateProject({
        fileAccess: false,
        pbsFolder: ""
      });

      return;
    }

    updateProject({ fileAccess: true });
  };

  return (
    <div className="p-2">
      <LabelAndTooltip
        label={[tSettings('general.fileaccess.label')]}
        infoData={[tSettings('general.fileaccess.info')]}
      />
      <ToggleSwitch
        state={config.project.fileAccess}
        onChange={handleFileAccessToggle}
        className="mb-4"
      />
      <AnimatePresence initial={false}>
        {config.project.fileAccess && (
          <motion.div
            key="project-folder-settings"
            initial={{ opacity: 0, height: 0, y: -20 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -20 }}
            transition={{ 
              duration: 0.3, 
              ease: "easeInOut",
              layout: {
                duration: 0.35,
                ease: "easeInOut"
              }
            }}
            className="overflow-hidden"
          >
            <LabelAndTooltip
              label={[tSettings('general.projectfolder.label')]}
              infoData={[tSettings('general.projectfolder.info')]}
            />
            <div className="lg:flex space-x-4 space-y-4 mb-4">
              <InputText
                readOnly
                value={config.project.pbsFolder}
                placeholder={tSettings('general.projectfolder.placeholder')}
                width={38}
                table
                extraClass="content-box-wauto lg:flex-1 lg:min-w-0 min-w-full lg:mb-0 mb-2 lg:max-w-[50%]"
              />
              <ColorButton
                text={tButtons('changeproject')}
                color="blue-800"
                action={handleSelectProjectFolder}
                extraClass="shrink-0 lg:min-w-22 w-full lg:w-auto"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LabelAndTooltip
        label={[tSettings('general.installedplugins.label')]}
        infoData={[tSettings('general.installedplugins.info')]}
      />
      <div className="flex space-x-8">
        <div>
          <ToggleSwitch
            label={tSettings('general.installedplugins.armp.label')}
            state={config.project.plugins.arckyRMPlugin}
            onChange={(value) => updateProject({ plugins: { ...config.project.plugins, arckyRMPlugin: value } })}
            className="mb-4"
          />
        </div>
        <div>
          <ToggleSwitch
            label={tSettings('general.installedplugins.apmp.label')}
            state={config.project.plugins.arckyPMPlugin}
            onChange={(value) => updateProject({ plugins: { ...config.project.plugins, arckyPMPlugin: value } })}
            className="mb-4"
          />
        </div>
      </div>
    </div>
  )
}