// Class strings shared by the header, the mobile menu and the footer.
// Colour moves over 150 ms, the press scale over 160 ms (Tailwind 4 `scale` property).
const PRESS = "transition-[color,scale] duration-150 ease-(--ease-out) active:scale-[0.97]";

export const iconLink = `relative inline-flex size-11 shrink-0 items-center justify-center text-muted hover:text-foreground ${PRESS}`;

export const textLink = `inline-flex min-h-11 items-center text-muted hover:text-foreground ${PRESS}`;

export const externalProps = { target: "_blank", rel: "noopener noreferrer" } as const;
