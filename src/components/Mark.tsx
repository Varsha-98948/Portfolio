/** The mark: a wide screen and a phone, the two shapes most of this work lives in. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M17 24H5.500A2.500 2.500 0 0 1 3 21.500v-13A2.500 2.500 0 0 1 5.500 6h21A2.500 2.500 0 0 1 29 8.500V9" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" />
      <rect x="19" y="12" width="10.500" height="17" rx="2.600" fill="var(--mark, var(--hot))" />
    </svg>
  );
}
