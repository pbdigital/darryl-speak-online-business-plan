"use client";

import { cn } from "@/lib/utils";

interface StepContainerProps {
  children: React.ReactNode;
  className?: string;
  /** A wider centred column, for pages with a grid such as the Project Matrix. */
  wide?: boolean;
}

export function StepContainer({ children, className, wide = false }: StepContainerProps) {
  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-bottom-4 min-h-screen bg-gradient-to-b from-[#e8f4f8]/30 via-white to-white pb-8 duration-500",
        className
      )}
    >
      <div className={cn("mx-auto px-4 py-8 md:px-6 md:py-12", wide ? "max-w-4xl" : "max-w-2xl")}>
        {children}
      </div>
    </div>
  );
}
