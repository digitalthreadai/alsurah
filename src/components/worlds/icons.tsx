interface P { size?: number | string; className?: string }
const Svg = ({ size = 24, className, children }: P & { children: React.ReactNode }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{children}</svg>;
/** Drawn to match the Lucide icons beside them. */
export const DomeIcon = (p: P) => <Svg {...p}><path d="M12 2v2.5" /><path d="M4.5 14C4.5 9 9 7.5 12 4.5 15 7.5 19.5 9 19.5 14" /><path d="M3 14h18" /><path d="M5 14v7M19 14v7M3 21h18" /><path d="M10 21v-2.5a2 2 0 0 1 4 0V21" /></Svg>;
export const LampIcon = (p: P) => <Svg {...p}><path d="M12 2v2M12 4 8 8M12 4l4 4" /><path d="M8 8h8l-1.5 3.5a5 5 0 1 1-5 0Z" /><path d="M9.5 21h5" /><path d="M12 14.5v2" /></Svg>;
export const BookIcon = (p: P) => <Svg {...p}><rect x="4" y="3" width="5" height="18" rx="1" /><rect x="9" y="6" width="4.5" height="15" rx="1" /><path d="m14.7 7.3 3.3-.9 3.7 13.5-3.3.9Z" /><path d="M4 8h5M4 16.5h5" /></Svg>;
/** A star held in a niche: the page itself, whichever place is chosen. */
export const PlaceIcon = (p: P) => <Svg {...p}><path d="M4 21V11C4 7 9 6 12 2.5 15 6 20 7 20 11v10Z" /><path d="m12 9.5 1.2 2 2.3-.4-.4 2.3 2 1.2-2 1.2.4 2.3-2.3-.4-1.2 2-1.2-2-2.3.4.4-2.3-2-1.2 2-1.2-.4-2.3 2.3.4Z" strokeWidth={1.5} /></Svg>;
