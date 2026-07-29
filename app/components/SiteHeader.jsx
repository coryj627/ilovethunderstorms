"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/blog", label: "Blog" },
  { href: "/stats", label: "Stats" },
  { href: "/shop", label: "Shop" },
  { href: "/outreach", label: "Outreach" }
];

const themeStorageKey = "ilts-theme";

const getInitialTheme = () => {
  if (typeof window === "undefined") {
    return "light";
  }

  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === "dark" || savedTheme === "light") {
      return savedTheme;
    }
  } catch {
    // Ignore storage access failures and fall back to system preference.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export default function SiteHeader() {
  const pathname = usePathname();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // Ignore storage failures in privacy modes.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/">
          I<span>Love</span>ThunderStorms
        </Link>

        <nav className="main-nav" aria-label="Primary">
          <ul>
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={isActive ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-controls">
          <button
            className="theme-toggle"
            type="button"
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            <span>Toggle theme</span>
          </button>
        </div>
      </div>
    </header>
  );
}
