import type { ReactNode } from "react";
import {
  Button,
  ChevronDownIcon,
  ExternalLinkIcon,
} from "@polyutils/components";

type SoftwareLink = {
  label: string;
  href: string;
};

type SoftwareCardProps = {
  title: string;
  content: ReactNode;
  details: ReactNode;
  labels?: string[];
  links?: SoftwareLink[];
  onOpen?: () => void;
};

export default function SoftwareCard({
  title,
  content,
  details,
  labels = [],
  links = [],
  onOpen,
}: SoftwareCardProps) {
  return (
    <details
      className="software-card"
      onToggle={(event) => {
        if (event.currentTarget.open) onOpen?.();
      }}
    >
      <summary className="software-card__summary">
        <span className="software-card__heading">
          <span className="software-card__title">{title}</span>
          <span className="software-card__preview">{content}</span>
        </span>
        {labels.length > 0 && (
          <span className="software-card__labels" aria-label="Technologies">
            {labels.map((label) => (
              <span className="software-card__label" key={label}>
                {label}
              </span>
            ))}
          </span>
        )}
        <ChevronDownIcon
          className="software-card__toggle"
          aria-hidden="true"
          style={{ fontSize: "1.5rem" }}
        />
      </summary>
      <div className="software-card__details">
        <div className="software-card__details-copy">{details}</div>
        {links.length > 0 && (
          <div className="software-card__links">
            {links.map((link) => (
              <Button
                appearance="outline"
                shape="square"
                size="small"
                className="software-card__link"
                key={link.href}
                iconAfter={
                  <ExternalLinkIcon
                    aria-hidden="true"
                    style={{ fontSize: "1rem" }}
                  />
                }
                onClick={() => openExternalLink(link.href)}
              >
                {link.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

function openExternalLink(href: string) {
  const openedWindow = window.open(href, "_blank");
  if (openedWindow) openedWindow.opener = null;
}
