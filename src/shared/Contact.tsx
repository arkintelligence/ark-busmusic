import { brand } from "./brand";
import "./contact.css";

export function InstagramLink({ compact = false }: { compact?: boolean }) {
  return (
    <a
      className={compact ? "instagram-compact" : undefined}
      href={brand.instagram}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Instagram ${brand.handle}`}
      title={`Instagram ${brand.handle}`}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.25" />
        <circle cx="17.4" cy="6.7" r="1.2" fill="currentColor" stroke="none" />
      </svg>
      {!compact && brand.handle}
    </a>
  );
}

export function Contact() {
  return (
    <address className="company-contact" lang="en">
      <div className="contact-links">
        <a href={brand.url} target="_blank" rel="noopener">
          <img alt="" src={brand.logo} />
          {brand.domain}
        </a>
        <InstagramLink />
      </div>
      <span>{brand.address.join(" ")}</span>
    </address>
  );
}
