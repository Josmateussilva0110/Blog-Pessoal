import { useLocation } from "react-router-dom";
import { SITE } from "@/config/constants";
import { ROUTES } from "@/config/routes";
import { PAGE_WIDTH_CLASS } from "@/components/layout/pageWidth";
import { cn } from "@/lib/cn";
import { DEFAULT_SITE_LINKS } from "@/config/siteLinks.defaults";
import { usePublicSiteLinks } from "@/features/site-links/hooks/useSiteLinks";

export function Footer() {
  const { pathname } = useLocation();
  const year = new Date().getFullYear();
  const { data: siteLinks } = usePublicSiteLinks();
  const socialLinks = siteLinks?.social ?? DEFAULT_SITE_LINKS.social;
  // Na home os links sociais já aparecem na faixa de contato logo acima
  const showSocial = pathname !== ROUTES.home;

  return (
    <footer className="mt-12 px-4 pb-6 sm:mt-16 sm:px-6">
      <div
        className={cn(
          "mx-auto flex flex-col items-center gap-3 px-2 pt-3 text-center text-caption text-home-muted",
          PAGE_WIDTH_CLASS,
        )}
      >
        <p>
          © {year} {SITE.author}
        </p>
        {showSocial && (
          <div className="flex flex-wrap justify-center gap-x-2">
            {socialLinks.map((link) => (
              <a
                key={`${link.label}-${link.href}`}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                // Área de toque de 44px: o texto pequeno sozinho é um alvo difícil no celular
                className="inline-flex min-h-11 items-center rounded-tile px-3 capitalize transition-colors hover:text-home-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
