"use client";

import { useActionState } from "react";
import { motion } from "motion/react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <motion.form
      action={action}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, x: state?.error ? [0, -8, 8, -5, 5, 0] : 0 }}
      transition={{ duration: 0.45 }}
      className="mt-8 rounded-[24px] bg-cream-50 p-6"
    >
      <label className="block">
        <span className="text-[14px] font-semibold">Email</span>
        <input name="email" type="email" required autoComplete="username" className="mt-1.5 h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20" />
      </label>
      <label className="mt-4 block">
        <span className="text-[14px] font-semibold">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="mt-1.5 h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20" />
      </label>
      {state?.error && <p className="mt-3 text-[14px] font-medium text-berry-600">{state.error}</p>}
      <motion.button
        whileTap={{ scale: 0.97 }}
        disabled={pending}
        className="btn-shine mt-5 flex h-12 w-full items-center justify-center rounded-full bg-forest-800 font-semibold text-cream-50 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </motion.button>
    </motion.form>
  );
}
