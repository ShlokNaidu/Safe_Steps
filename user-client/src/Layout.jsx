import React, { useState } from "react";
import { motion } from "framer-motion";
import { NavLink } from 'react-router-dom';
import Logo from './components/Logo';

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-900 antialiased">
      <nav className="max-w-5xl mx-auto px-6 py-5 lg:py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo />
            <div className="hidden sm:block">
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight">SafeSteps</h1>
              <p className="text-sm lg:text-base text-slate-500">Live safety & incident reporting</p>
            </div>
            {/* Mobile label between logo and hamburger */}
            <div className="md:hidden ml-2">
              <div className="text-base font-semibold">Safe Steps</div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/" className={({ isActive }) => `text-base lg:text-lg px-3 py-2 rounded-md font-semibold ${isActive ? 'underline text-red-600' : 'text-red-600 hover:underline'}`} end>Panic</NavLink>
            <NavLink to="/map" className={({ isActive }) => `text-base lg:text-lg px-3 py-2 rounded-md ${isActive ? 'underline text-slate-900' : 'text-slate-700 hover:text-slate-900'}`}>Map</NavLink>
            <NavLink to="/report" className={({ isActive }) => `text-base lg:text-lg px-3 py-2 rounded-md ${isActive ? 'underline text-slate-900' : 'text-slate-700 hover:text-slate-900'}`}>Report</NavLink>
          </div>

          <div className="md:hidden">
            <button
              aria-label="Toggle menu"
              onClick={() => setOpen((v) => !v)}
              className="p-2 rounded-md bg-white/70 backdrop-blur-sm border"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden mt-3 px-2 space-y-2">
            <NavLink to="/" onClick={() => setOpen(false)} className={({ isActive }) => `block w-full px-3 py-2 rounded-lg font-semibold bg-white/70 ${isActive ? 'underline text-red-600' : 'text-red-600'}`} end>Panic</NavLink>
            <NavLink to="/map" onClick={() => setOpen(false)} className={({ isActive }) => `block w-full px-3 py-2 rounded-lg bg-white/70 ${isActive ? 'underline text-slate-900' : 'text-slate-700'}`}>Map</NavLink>
            <NavLink to="/report" onClick={() => setOpen(false)} className={({ isActive }) => `block w-full px-3 py-2 rounded-lg bg-white/70 ${isActive ? 'underline text-slate-900' : 'text-slate-700'}`}>Report</NavLink>
            
          </div>
        )}

      </nav>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          {children}
        </motion.div>
      </main>

      {/* <footer className="mt-8 py-6 border-t bg-transparent">
        <div className="max-w-5xl mx-auto px-4 text-sm text-slate-500">Made for HackIndore</div>
      </footer> */}
    </div>
  );
}