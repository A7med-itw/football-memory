import { db, type DeviceImage } from './log'
import type { Club } from '../model'

export function withDeviceImages(clubs: Club[], images: DeviceImage[]): Club[] {
  const entries = new Map(images.map((i) => [i.club, i.png]))
  return clubs.map((club) => {
    const file = entries.get(club.id)
    if (club.crests.length || !file?.startsWith('data:image/png;base64,')) return club
    return { ...club, crests: [{ license: 'Device', era: 'current', file }] }
  })
}

// Only persist a bounded, re-encoded raster. Never put input bytes in a page URL.
export async function saveArtwork(file: File, owner: string, club: string) {
  if (!file.size || file.size > 2 * 1024 * 1024) throw Error('size')
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const signature = (...numbers: number[]) => numbers.every((v, i) => b[i] === v)
  const raster =
    file.type === 'image/png'
      ? signature(137, 80, 78, 71, 13, 10, 26, 10)
      : file.type === 'image/jpeg'
        ? signature(255, 216, 255)
        : file.type === 'image/webp' &&
          signature(82, 73, 70, 70) &&
          String.fromCharCode(...b.slice(8)) === 'WEBP'
  if (!raster) throw Error('format')
  const image = await createImageBitmap(file)
  try {
    if (!image.width || !image.height || Math.max(image.width, image.height) > 4096)
      throw Error('dimensions')
    const scale = Math.min(1, 384 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw Error('canvas')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const png = canvas.toDataURL('image/png')
    await db.images.put({ owner, club, png })
  } finally {
    image.close()
  }
}
