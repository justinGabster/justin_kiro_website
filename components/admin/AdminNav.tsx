"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import styles from "@/components/admin/Admin.module.css"

const links = [
  ["/admin", "Overview"],
  ["/admin/projects", "Projects"],
  ["/admin/events", "Events"],
  ["/admin/certifications", "Certifications"],
  ["/admin/settings", "Settings"],
] as const

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className={styles.nav} aria-label="Admin navigation">
      {links.map(([href, label]) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={`${styles.navLink} ${active ? styles.active : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
