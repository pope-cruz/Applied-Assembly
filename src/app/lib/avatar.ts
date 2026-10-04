/** Up to two initials from the first and last words that start with a letter, else the email. */
export function initials(name: string, email = '') {
  const words = name.trim().split(/\s+/).filter((word) => /^\p{L}/u.test(word))
  const first = (word: string | undefined) => (word ? Array.from(word)[0] : '')
  const letters = words.length > 1 ? first(words[0]) + first(words[words.length - 1]) : first(words[0]) || first(email)
  return letters.toUpperCase() || '?'
}

export const AVATAR_SIZE = 256
/** Larger originals are refused before decoding so a phone can't stall on a huge file. */
export const AVATAR_SOURCE_MAX_BYTES = 15 * 1024 * 1024

/** The centered square that fills a `size` square from a `width`×`height` image. */
export function centerSquare(width: number, height: number) {
  const side = Math.min(width, height)
  return { x: (width - side) / 2, y: (height - side) / 2, side }
}

/** Crops a photo to a centered square and shrinks it to a small JPEG for upload. */
export async function prepareAvatar(file: File): Promise<Blob> {
  if (file.size > AVATAR_SOURCE_MAX_BYTES) throw new Error('Choose a photo under 15 MB.')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Brie can’t read that file. Choose a JPG, PNG, or WebP photo.')
  }
  const { x, y, side } = centerSquare(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const context = canvas.getContext('2d')!
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  context.drawImage(bitmap, x, y, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
  if (!blob) throw new Error('Brie can’t read that file. Choose a JPG, PNG, or WebP photo.')
  return blob
}
