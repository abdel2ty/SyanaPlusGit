'use client';
import Client from '@/components/Client';
import Gallery from '@/components/Gallery';
export default function Page() { return <Client>{() => <Gallery active/>}</Client>; }
