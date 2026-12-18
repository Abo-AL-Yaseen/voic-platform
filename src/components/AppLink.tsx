import type { ReactNode } from "react";

export default function AppLink({
  href,
  go,
  className,
  "aria-current": current,
  children,
}: {
  href: string;
  go: (href: string) => void;
  className?: string;
  "aria-current"?: "page";
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      aria-current={current}
      onClick={(event) => {
        if (
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}
