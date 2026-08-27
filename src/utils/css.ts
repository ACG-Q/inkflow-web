export function escapeCSSString(str: string): string {
  return str.replace(/['"\\]/g, '\\$&')
}
