import type { ReactNode } from "react";

export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="hidden min-h-screen items-center justify-center bg-[oklch(0.15_0.01_240)] p-6 md:flex">
      {/* Phone shell */}
      <div className="relative h-[812px] w-[375px] rounded-[3rem] border-[6px] border-[oklch(0.25_0.01_240)] bg-[oklch(0.1_0.01_240)] shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
        {/* Notch / Dynamic Island */}
        <div className="absolute left-1/2 top-2 z-50 h-[28px] w-[120px] -translate-x-1/2 rounded-full bg-[oklch(0.1_0.01_240)]" />

        {/* Side buttons */}
        <div className="absolute -left-[8px] top-[120px] h-[30px] w-[3px] rounded-l-sm bg-[oklch(0.3_0.01_240)]" />
        <div className="absolute -left-[8px] top-[170px] h-[55px] w-[3px] rounded-l-sm bg-[oklch(0.3_0.01_240)]" />
        <div className="absolute -left-[8px] top-[235px] h-[55px] w-[3px] rounded-l-sm bg-[oklch(0.3_0.01_240)]" />
        <div className="absolute -right-[8px] top-[170px] h-[70px] w-[3px] rounded-r-sm bg-[oklch(0.3_0.01_240)]" />

        {/* Screen area */}
        <div className="absolute inset-[6px] flex overflow-hidden rounded-[2.4rem] bg-background">
          <div className="flex h-full w-full flex-col overflow-y-auto">
            {children}
          </div>
        </div>

        {/* Home indicator */}
        <div className="absolute bottom-2 left-1/2 z-50 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-[oklch(0.5_0.01_240)]" />
      </div>
    </div>
  );
}

/**
 * On mobile viewports, render children directly (no frame needed — they're already on a phone).
 * On desktop, wrap in the phone bezel.
 */
export function ResponsivePhoneFrame({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Mobile: render directly */}
      <div className="md:hidden">{children}</div>
      {/* Desktop: phone frame */}
      <PhoneFrame>{children}</PhoneFrame>
    </>
  );
}