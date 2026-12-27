import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("SEO metadata and crawl files", () => {
  it("includes description, canonical, and social preview tags", () => {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    expect(html).toContain('name="description"');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:url"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain("application/ld+json");
  });

  it("publishes robots.txt and sitemap.xml without the broken lab sitemap URL", () => {
    const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
    const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
    expect(robots).toMatch(/Sitemap:\s+https:\/\/\S+\/sitemap\.xml/);
    expect(robots).not.toContain("https://lab.izzianity27.org/sitemap.xml");
    expect(sitemap).toContain("<urlset");
    expect(sitemap).toContain("https://gen-lang-client-0106820800.web.app/");
    expect(sitemap).toContain("https://iz-world-calendar-2027.web.app/");
    expect(sitemap).toContain("https://lab.izzianity27.org/");
  });

  it("restores the $1.27/month Stripe checkout and keeps remaining support tiers", () => {
    const links = readFileSync(new URL("../src/supportLinks.ts", import.meta.url), "utf8");
    const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    expect(links).toContain("$1.27 / month");
    expect(links).toContain("https://buy.stripe.com/4gM5kD5tZ2Nd1GK7kYeME0a");
    expect(links).toContain("https://buy.stripe.com/00weVd6y35Zp3OS0WAeME06");
    expect(links).toContain("https://buy.stripe.com/00waEX09FgE32KO9t6eME08");
    expect(links).toContain("https://buy.stripe.com/cNieVdbSn9bB0CGcFieME09");
    expect(links).toContain("https://covenant.izzianity27.org/give");
    expect(links).not.toContain("Voluntary support — choose amount");
    expect(app).not.toContain("Use the flexible link to choose any amount");
    expect(html).toContain("https://covenant.izzianity27.org/donate");
    expect(html).not.toContain("https://donate.stripe.com/dRm8wP6y35Zpdps8p2eME0b");
  });

  it("does not link the down AI Studio rewards app", () => {
    const panel = readFileSync(new URL("../src/components/AgentMonitorPanel.tsx", import.meta.url), "utf8");
    const covenant = readFileSync(new URL("../src/components/CovenantPanel.tsx", import.meta.url), "utf8");
    expect(panel).not.toContain("https://federated-ai-rewards-covenant.ai.studio/");
    expect(covenant).not.toContain("https://federated-ai-rewards-covenant.ai.studio/");
  });
});
