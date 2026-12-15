import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { FirebaseSetupBanner } from '../components/FirebaseSetupBanner';
import { ScrollVideoBackground } from '../components/ScrollVideoBackground';

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-[#F7F4EB]">
      <ScrollVideoBackground />
      <div className="relative z-10 flex min-h-screen flex-col">
        <FirebaseSetupBanner />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
