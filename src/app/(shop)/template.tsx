"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

/** Set once the first page is up. */
let started = false;

/** Soft fade whenever the route changes, but not on the first page: it would stay invisible,
    leaving an empty cream screen, until the scripts have loaded. No movement: it would drag the fixed order bar along. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [fade] = useState(() => started);
  useEffect(() => {
    started = true;
  }, []);
  return (
    <motion.main
      initial={fade ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.main>
  );
}
