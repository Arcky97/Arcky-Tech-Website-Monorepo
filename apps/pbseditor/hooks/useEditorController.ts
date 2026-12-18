
type EditorControllerProps = {
  pbsType: string;
  header: { singular: string, plural: string };
  parser: (content: any) => void;
  stringifier: (object: any) => void;
  configKeys: string[];
  blankEntry: any;
  otherFiles?: any;
}

export function useEditorController({ pbsType, header, parser, stringifier, configKeys, blankEntry, otherFiles}: EditorControllerProps) {
  
}