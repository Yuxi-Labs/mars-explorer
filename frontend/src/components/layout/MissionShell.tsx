"use client";

import { ReactNode } from "react";
import clsx from "clsx";

interface MissionShellProps {
  topBar: ReactNode;
  sidebar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
  overlays?: ReactNode;
  isSidebarOpen: boolean;
  onSidebarToggle: () => void;
}

export default function MissionShell({
  topBar,
  sidebar,
  footer,
  children,
  overlays,
  isSidebarOpen,
  onSidebarToggle,
}: MissionShellProps) {
  return (
    <div className="grid h-screen grid-rows-[auto_1fr_auto] bg-bg-primary text-white">
      <header className="z-40 shadow-lg shadow-black/40">{topBar}</header>

      <div className="relative flex overflow-hidden">
        <aside
          className={clsx(
            "fixed inset-y-0 left-0 z-30 w-72 flex-shrink-0 transform bg-bg-secondary shadow-lg shadow-black/40 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
            isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          )}
        >
          <div className="flex h-full flex-col overflow-hidden border-r border-border/70">
            <div className="flex-1 overflow-y-auto">{sidebar}</div>
          </div>
        </aside>

        {isSidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={onSidebarToggle}
          />
        )}

        <main className="flex-1 overflow-hidden">
          <div className="flex h-full flex-col overflow-hidden">
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8 overflow-hidden">
              <div className="flex-1 overflow-hidden">{children}</div>
            </div>
          </div>
        </main>
      </div>

      <footer className="z-40 bg-bg-tertiary/85 backdrop-blur">{footer}</footer>

      {overlays}
    </div>
  );
}
