export const petaloMarkSrc = `${import.meta.env.BASE_URL}petalo-mark.svg`

export function PetaloMark() {
  return <img className="docs-mark" src={petaloMarkSrc} width={24} height={24} alt="" aria-hidden="true" />
}
