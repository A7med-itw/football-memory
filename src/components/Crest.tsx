import { imagePath, type Item } from '../model'
export function Badge({ item, mask = 0 }: { item: Item; mask?: number }) {
  if (!item.crest) return null
  return (
    <span className={'crest mask' + mask}>
      <img src={imagePath(item.crest)} alt="" draggable={false} />
    </span>
  )
}
