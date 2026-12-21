export default function matchesPBSType(
  filename: string,
  pbsType: string
): boolean {
  return filename.startsWith(pbsType);
}