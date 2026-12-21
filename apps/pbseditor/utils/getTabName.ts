interface TabNameEntry {
  id: string;
  name?: string;
}

interface MapMetadataEntry {
  id: string;
  name: string;
}

export interface TabNameOtherEntries {
  map_metadata?: MapMetadataEntry[];
}

export default function getTabName(
  data: TabNameEntry,
  otherEntries: TabNameOtherEntries,
  file: string 
): string {
  if (!data.id) return "";

  const isEncounters = file.startsWith("encounters");
  const isMapMetadata = file.startsWith("map_metadata");
  const isTownMap = file.startsWith("town_map");

  if (isMapMetadata || isTownMap) {
    return `${data.id} - ${data.name || "Unnamed"}`;
  } 

  if (isEncounters) {
    const mapMetadata = otherEntries.map_metadata;

    if (!mapMetadata?.length) {
      return data.id;
    }

    const mapId = data.id.split(",")[0];

    const mapName = mapMetadata.find(
      entry => entry.id === mapId
    )?.name;

    return `${data.id} - ${mapName || "Unnamed"}`;
  }

  return data.id;
}