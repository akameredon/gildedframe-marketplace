import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'GildedFrame AI — Create. Inspire. Generate.', description: 'Discover premium AI image prompts and create extraordinary visuals.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
