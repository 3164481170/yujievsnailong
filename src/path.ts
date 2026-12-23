// Only the optional stand-alone HTML defines the data-URL dictionary.
declare global {
  interface Window {
    embeddedAssets?: Record<string, string>
  }
}
export function asset(file: string) {
  return window.embeddedAssets?.[file] ?? import.meta.env.BASE_URL + 'assets/' + file
}
