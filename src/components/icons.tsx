import * as lucide from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXTwitter, faFacebook, faWhatsapp, faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
  faCircleUser,
  faHouse,
  faStore,
  faUsers,
  faGear,
  faFileInvoiceDollar,
  faFolderOpen,
  faWrench,
  faChartLine,
  faClipboardList,
  faReceipt,
  faCreditCard,
  faTriangleExclamation,
  faCircleCheck,
  faCircleXmark,
  faSpinner,
  faLock,
  faRightFromBracket,
} from "@fortawesome/free-solid-svg-icons";

/**
 * Unified icon renderer (FR-ICON-01..05).
 * Lucide is the primary library for interface icons; Font Awesome supplies brand
 * icons and the solid glyphs Lucide does not cover.
 */

const lucideIcons = lucide.icons as unknown as Record<
  string,
  React.ComponentType<{ className?: string; size?: number | string; strokeWidth?: number }>
>;

function toPascalCase(name: string) {
  return name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

const fontAwesomeSolid: Record<string, typeof faHouse> = {
  "circle-user": faCircleUser,
  house: faHouse,
  store: faStore,
  users: faUsers,
  gear: faGear,
  "file-invoice-dollar": faFileInvoiceDollar,
  "folder-open": faFolderOpen,
  wrench: faWrench,
  "chart-line": faChartLine,
  "clipboard-list": faClipboardList,
  receipt: faReceipt,
  "credit-card": faCreditCard,
  "triangle-exclamation": faTriangleExclamation,
  "circle-check": faCircleCheck,
  "circle-xmark": faCircleXmark,
  spinner: faSpinner,
  lock: faLock,
  "right-from-bracket": faRightFromBracket,
};

const fontAwesomeBrands: Record<string, typeof faXTwitter> = {
  "x-twitter": faXTwitter,
  facebook: faFacebook,
  whatsapp: faWhatsapp,
  instagram: faInstagram,
};

export type IconProps = {
  library?: string;
  name: string;
  className?: string;
  size?: number;
  strokeWidth?: number;
  label?: string;
};

export function Icon({
  library = "lucide",
  name,
  className,
  size = 20,
  strokeWidth = 2,
  label,
}: IconProps) {
  if (library === "fontawesome") {
    const brands = fontAwesomeBrands[name];
    const solid = fontAwesomeSolid[name];
    if (brands) {
      return (
        <FontAwesomeIcon
          icon={brands}
          className={className}
          title={label}
          aria-hidden={label ? undefined : true}
        />
      );
    }
    if (solid) {
      return (
        <FontAwesomeIcon
          icon={solid}
          className={className}
          title={label}
          aria-hidden={label ? undefined : true}
        />
      );
    }
  }

  const LucideIcon = lucideIcons[toPascalCase(name)] ?? lucideIcons.Wrench;
  return (
    <LucideIcon
      className={className}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    />
  );
}

export { lucide };
