import { ArrowRight, PencilLine } from "lucide-react";
import { Link } from "react-router-dom";
import { Surface } from "@/components/ui/surface";
import { CONTACT_EMAIL } from "@/data/offers";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/*
  The one link to paid advisory on each page. Place it below the main content, never
  between ranked rows. It takes names and slugs only, so it cannot affect or depend on
  how a vendor is ranked.
*/

type AdvisoryCTAProps = { className?: string } & (
  | { variant: "home" }
  | { variant: "pricing" }
  | { variant: "market"; slug: string; market: string }
  | { variant: "vendor"; slug: string; vendor: string; pageUrl: string }
);

const TEARDOWN = "/advisory#positioning-teardown";

/** "Splunk SOAR (Cisco)" → "Splunk SOAR" */
const shortName = (name: string) => name.replace(/\s*\([^)]*\)/g, "").trim();

const correctionMailto = (vendor: string, pageUrl: string) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Correction: ${vendor}`)}&body=${encodeURIComponent(
    `Vendor: ${vendor}\nPage: ${pageUrl}\n\nWhat is wrong:\n\nWhat it should say:\n\nLink to a source:\n`
  )}`;

function content(props: AdvisoryCTAProps) {
  switch (props.variant) {
    case "home":
      return {
        title: "Do you sell into these markets?",
        text: "See how you compare with your closest rivals, and what they changed this month.",
        link: "See vendor services",
        to: "/advisory",
      };
    case "market":
      return {
        title: `Building in ${shortName(props.market)}?`,
        text: "Get a positioning teardown: where you sit, your three closest rivals and how your pricing compares.",
        link: "Get a positioning teardown",
        to: TEARDOWN,
      };
    case "pricing":
      return {
        title: "Compare your pricing with your closest rivals",
        text: "A positioning teardown sets your pricing beside the three vendors you compete with most.",
        link: "Get a positioning teardown",
        to: TEARDOWN,
      };
    case "vendor":
      return {
        title: `Work at ${shortName(props.vendor)}?`,
        text: "Tell us if anything here is wrong. Corrections are free, and buying a service never changes a profile or ranking.",
        link: "See vendor services",
        to: "/advisory",
      };
  }
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const BUTTON = `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${FOCUS}`;
const PRIMARY = "bg-primary text-primary-foreground hover:bg-primary/90";
const SECONDARY = "border border-border bg-card/40 text-foreground hover:border-primary/40 hover:text-primary";

export function AdvisoryCTA(props: AdvisoryCTAProps) {
  const { title, text, link, to } = content(props);
  const isVendor = props.variant === "vendor";
  const event = { page_type: props.variant, page_slug: "slug" in props ? props.slug : props.variant };

  return (
    <aside aria-label="For vendors" data-advisory-cta={props.variant} className={props.className}>
      <Surface
        variant="muted"
        padding="lg"
        className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between"
      >
        <div className="max-w-2xl">
          <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
          {props.variant === "vendor" ? (
            <a
              href={correctionMailto(props.vendor, props.pageUrl)}
              onClick={() => trackEvent("correction_click", event)}
              className={cn(BUTTON, PRIMARY)}
            >
              <PencilLine className="h-4 w-4" aria-hidden="true" />
              Correct a fact (free)
            </a>
          ) : null}
          <Link
            to={to}
            onClick={() => trackEvent("advisory_click", event)}
            className={cn(BUTTON, isVendor ? SECONDARY : PRIMARY)}
          >
            {link}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Surface>
    </aside>
  );
}
