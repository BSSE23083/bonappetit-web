export function InstagramIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </svg>
  );
}

/** Chat bubble with a phone handset, used on WhatsApp buttons. */
export function WhatsAppIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5Z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      <path
        d="M8.6 7.4c.3-.6.8-.6 1.1-.1l1 1.7c.2.4.1.8-.2 1.1l-.6.5c.6 1.3 1.6 2.3 2.9 2.9l.5-.6c.3-.3.7-.4 1.1-.2l1.7 1c.5.3.5.8-.1 1.1-1.3.8-2.9.8-4.4.1a8.6 8.6 0 0 1-3.9-3.9c-.7-1.5-.7-3.1.1-4.4Z"
        fill="currentColor"
      />
    </svg>
  );
}
