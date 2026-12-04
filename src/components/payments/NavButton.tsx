"use client";

import { Button } from "@b4/react";

/** Buton b4 care duce la o altă pagină (Button din b4 e doar <button>). */
export function NavButton({
  href,
  children,
  variant = "secondary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <Button variant={variant} size="lg" onClick={() => window.location.assign(href)}>
      {children}
    </Button>
  );
}
