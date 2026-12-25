export type PBSStorageMode = "directory" | "upload";

export interface PBSStorage {
  mode: PBSStorageMode;

  listFiles(pbsType: string): Promise<string[]>;

  readFile(file: string): Promise<string>;

  writeFile(
    file: string,
    content: string
  ): Promise<void>;

  downloadFile(file: string): Promise<void>;

  clearWorkspace(): Promise<void>;
}