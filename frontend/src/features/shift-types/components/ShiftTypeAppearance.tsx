export function ShiftTypeAppearance({ name, colorCode }: { name?: string; colorCode?: string }) {
  const color = colorCode && typeof CSS !== 'undefined' && CSS.supports('background-color', colorCode) ? colorCode : undefined;
  return <span className="shift-type-name"><span className="shift-type-swatch" style={color ? { backgroundColor: color } : undefined} aria-hidden="true" />{name}</span>;
}
