"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import logo from "@/assets/images/logo.png";

import styles from "./Header.module.css";

const links = [
  { href: "/#home", label: "Home" },
  { href: "/#diensten", label: "Diensten" },
  { href: "/#barbiers", label: "Onze barbiers" },
  { href: "/kapsels", label: "Kapsels" },
  { href: "/kapsels#reviews", label: "Reviews" },
  { href: "/#contact", label: "Contact" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1080px)");
    const onChange = () => desktop.matches && setOpen(false);

    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onChange);
    return () => {
      root.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onChange);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link href="/#home" className={styles.brand} onClick={close} aria-label="The Urban Barber Shop, naar de homepage">
          <Image src={logo} alt="" sizes="72px" className={styles.mark} />
          <span className={styles.wordmark}>
            <span>The Urban</span> <span>Barber Shop</span>
          </span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Hoofdmenu">
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-current={link.href === pathname ? "page" : undefined}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Link href="/#afspraak" className={`btn btn-primary ${styles.cta}`} onClick={close}>
            <span className={styles.ctaFull}>Afspraak maken</span>
            <span className={styles.ctaShort}>Afspraak</span>
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls="mobiel-menu"
            aria-label={open ? "Menu sluiten" : "Menu openen"}
            onClick={() => setOpen((value) => !value)}
          >
            <span className={styles.toggleLines} data-open={open} aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      <div id="mobiel-menu" ref={menuRef} className={styles.mobileMenu} hidden={!open}>
        <nav aria-label="Mobiel menu" className="container">
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} aria-current={link.href === pathname ? "page" : undefined}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/#afspraak" className={`btn btn-primary ${styles.mobileCta}`} onClick={close}>
            Afspraak maken
          </Link>
        </nav>
      </div>
    </header>
  );
}
