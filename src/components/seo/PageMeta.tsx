import { Helmet } from "react-helmet-async";

interface PageMetaProps {
  title: string;
  description: string;
  canonical: string;
  /** Defaults to the general share image. */
  ogImage?: string;
  /** Use the title as written, without the site name, to stay within what Google shows. */
  bareTitle?: boolean;
  jsonLd?: object;
}

const SHARE_IMAGES = "https://aienterpriseit.com/wp-content/plugins/autonomous-it-insights/app/og";
const MARKETS_WITH_IMAGE = ["aiops", "itom", "rpa", "agentops", "secops"];

/** Preview image for links shared on LinkedIn, Slack and elsewhere. Files are in public/og. */
export const shareImage = (market?: string) =>
  `${SHARE_IMAGES}/${market && MARKETS_WITH_IMAGE.includes(market) ? market : "default"}.png`;

const SITE_NAME = "AI Enterprise IT";

export function PageMeta({ title, description, canonical, ogImage = shareImage(), bareTitle, jsonLd }: PageMetaProps) {
  const fullTitle = bareTitle ? title : `${title} | ${SITE_NAME}`;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {jsonLd ? <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script> : null}
    </Helmet>
  );
}
