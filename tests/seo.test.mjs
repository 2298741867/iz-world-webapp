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

  it("does not link the down AI Studio rewards app", () => {
    const panel = readFileSync(new URL("../src/components/AgentMonitorPanel.tsx", import.meta.url), "utf8");
    const covenant = readFileSync(new URL("../src/components/CovenantPanel.tsx", import.meta.url), "utf8");
    expect(panel).not.toContain("https://federated-ai-rewards-covenant.ai.studio/");
    expect(covenant).not.toContain("https://federated-ai-rewards-covenant.ai.studio/");
  });
});
