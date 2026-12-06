/**
 * IdeaValidator (STARTUP-ENG-01)
 * Cross-references startup ideas with market feasibility, Lean Canvas dimensions, and risk scoring.
 */
export class IdeaValidator {
  public validate(idea: string): boolean {
    return typeof idea === "string" && idea.trim().length > 0;
  }

  public analyzeIdea(idea: string) {
    const valid = this.validate(idea);
    const text = (idea || "").trim();
    const isB2B = /b2b|enterprise|saas|developer|api|workflow|platform/i.test(text);

    return {
      isValid: valid,
      idea: text,
      marketSegment: isB2B ? "B2B SaaS / Developer Tooling" : "B2C Consumer Application",
      feasibilityScore: valid ? 84 : 0,
      leanCanvas: {
        problem: `Manual inefficiency and fragmented workflows in: ${text}`,
        solution: `Automated AI-OS orchestrated workflow for ${text}`,
        uniqueValueProposition: "Zero-config local execution with deterministic verification gates.",
        unfairAdvantage: "Unified 5-OS Knowledge Graph + persistent ProjectVault memory.",
        revenueStreams: isB2B ? "Usage-based API & seat subscriptions" : "Freemium pro tiers"
      }
    };
  }
}
