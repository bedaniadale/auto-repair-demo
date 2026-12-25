/** Bundled photos, keyed by file name. See CREDITS.md for sources. */
const files = import.meta.glob<string>('../assets/cars/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const byKey = new Map(
  Object.entries(files).map(([path, url]) => [path.replace('../assets/', '').replace('.webp', ''), url]),
)

/** Resolve a photo reference: a bundled key such as `cars/civic`, or a data URL as is. */
export function photoUrl(ref: string | undefined): string | undefined {
  if (!ref) return undefined
  return ref.startsWith('data:') ? ref : byKey.get(ref)
}
