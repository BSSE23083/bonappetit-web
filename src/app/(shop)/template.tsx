"use client";

import { useEffect, useState } from "react";

/** Set once the first page is up. */
let started = false;

/** Quick fade whenever the route changes (.page-in in globals.css), but not on the first page: it would
    stay invisible until the scripts have loaded. No movement: it would drag the fixed order bar along. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [fade] = useState(() => started);
  useEffect(() => {
    started = true;
  }, []);
  return <main className={fade ? "page-in" : undefined}>{children}</main>;
}
