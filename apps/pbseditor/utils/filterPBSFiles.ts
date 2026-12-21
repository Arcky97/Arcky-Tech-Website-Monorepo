export default function filterPBSFiles(
  files: string[],
  pbsType: string 
): string[] {
  return files.filter(file => {
    if (!file.endsWith(".txt")) return false;

    if (!file.startsWith(pbsType)) return false;

    if (pbsType === "pokemon") {
      if (
        file.startsWith("pokemon_forms") ||
        file.startsWith("pokemon_metrics")
      ) {
        return false;
      }
    }

    return true;
  });
}