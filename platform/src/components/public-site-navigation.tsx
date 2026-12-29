"use client";

import { useRef, type KeyboardEvent } from "react";
import { getPublicNavigation } from "./public-navigation";

type PublicNavigationProps = {
  activePath: string;
  includePrinciples?: boolean;
  publishedItems?: readonly { readonly href: string; readonly label: string }[];
};

export function PublicNavigation({ activePath, includePrinciples = false, publishedItems }: PublicNavigationProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElement>(null);
  const items = getPublicNavigation(activePath, publishedItems);
  const navigation = includePrinciples ? [...items, { href: "#principles", label: "Principles", isCurrent: false }] : items;
  if (!navigation.length) return null;

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }
  function handleKey(event: KeyboardEvent<HTMLDetailsElement>) {
    if (event.key === "Escape" && menu.current?.open) {
      event.preventDefault();
      closeMenu();
      toggle.current?.focus();
    }
  }

  const links = navigation.map((item, index) => (
    <a key={index + ":" + item.href} href={item.href}
      aria-current={item.isCurrent ? "page" : undefined}
      className={item.href === "/contact" ? "public-nav-contact" : undefined}
      onClick={closeMenu}>{item.label}</a>
  ));

  return (
    <>
      <nav aria-label="Main navigation" className="public-nav-desktop">{links}</nav>
      <details key={activePath} ref={menu} onKeyDown={handleKey} className="public-nav-mobile">
        <summary ref={toggle} className="public-menu-toggle" aria-label="Toggle main navigation">
          <span className="public-menu-label">Menu</span><span className="public-menu-close-label">Close</span><span aria-hidden="true" className="public-menu-icon"><i/><i/></span>
        </summary>
        <nav aria-label="Main navigation" className="public-mobile-links">{links}</nav>
      </details>
    </>
  );
}
