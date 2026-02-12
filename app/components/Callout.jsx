"use client";

import { useState } from "react";

export default function Callout({ label, children, defaultOpen = false, ...props }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="callout" {...props}>
      <a className="callout-toggle" href="#" onClick={(e) => { e.preventDefault(); setOpen((o) => !o); }} aria-expanded={open}>
        <span className="callout-chevron" aria-hidden="true">{open ? "▼" : "▶"}</span>
        {label}
      </a>
      {open && <div className="callout-body">{children}</div>}
    </div>
  );
}
