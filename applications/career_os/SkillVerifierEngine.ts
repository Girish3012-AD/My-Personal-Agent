/**
 * SkillVerifierEngine (CAREER-ENG-01)
 * Evaluates achievements, extracts atomic testable resume claims,
 * and evaluates interview answer credibility using the STAR framework.
 */
export interface AtomicResumeClaim {
  id: string;
  claimText: string;
  technology: string;
  hasMeasurableImpact: boolean;
  importanceScore: number; // 1-5
}

export interface AdaptiveEvaluationResult {
  claim: string;
  credibilityLevel: "Strongly supported" | "Partially supported" | "Weakly supported" | "Unsupported";
  scores: {
    relevance: number;
    technicalCorrectness: number;
    depth: number;
    ownership: number;
    starFormat: number;
  };
  rationale: string;
  nextQuestionStrategy: string;
}

export class SkillVerifierEngine {
  /**
   * Verifies a skill based on confidence threshold.
   * Rule: If ai_validated_confidence < 0.7, return "Unverified".
   */
  public verifySkill(skillName: string, confidence: number, evidenceId?: string): string {
    console.log(`[CareerOS] Verifying skill: ${skillName} (Confidence: ${confidence})`);

    if (confidence < 0.7) {
      return "Unverified";
    }

    if (!evidenceId) {
      console.warn(`[CareerOS] Skill ${skillName} verified but lacks evidence linkage.`);
    }

    return "Verified";
  }

  /**
   * Resume Intelligence Engine: Extracts atomic, independently testable claims from resume text.
   */
  public extractResumeClaims(resumeText: string): AtomicResumeClaim[] {
    const rawLines = (resumeText || "")
      .split(/\r?\n|[•·]|(?<=\.)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 15);

    const techPattern = /\b(Java|Python|TypeScript|JavaScript|React|Node\.js|AWS|Docker|Kubernetes|PostgreSQL|SQL|Redis|GraphQL|Kafka|Microservices|System Design|DSA)\b/i;
    const metricPattern = /\b(\d+%|\d+x|\$\d+|\d+\s*(ms|sec|users|req\/s|RPS|TB|GB))\b/i;
    const ownershipPattern = /\b(architected|built|designed|led|implemented|optimized|migrated|reduced|scaled|engineered)\b/i;

    return rawLines.map((line, idx) => {
      const techMatch = line.match(techPattern);
      const hasMetric = metricPattern.test(line);
      const hasOwnership = ownershipPattern.test(line);

      let score = 2;
      if (techMatch) score += 1;
      if (hasOwnership) score += 1;
      if (hasMetric) score += 1;

      return {
        id: `claim_${idx + 1}`,
        claimText: line,
        technology: techMatch ? techMatch[0] : "General Engineering",
        hasMeasurableImpact: hasMetric,
        importanceScore: Math.min(5, Math.max(1, score))
      };
    });
  }

  /**
   * Adaptive Interview Evaluator: Scores candidate answer against a tested resume claim.
   */
  public evaluateAnswer(claim: string, question: string, answerTranscript: string): AdaptiveEvaluationResult {
    const answer = (answerTranscript || "").trim();
    const wordCount = answer ? answer.split(/\s+/).length : 0;

    const hasOwnership = /\b(I built|I designed|I implemented|I debugged|I architected|my responsibility|I led)\b/i.test(answer);
    const hasSituationTask = /\b(when|problem|challenge|bottleneck|goal|requirement|incident)\b/i.test(answer);
    const hasResult = /\b(result|reduced|improved|latency|throughput|production|\d+%|\d+ms)\b/i.test(answer);
    const hasDepth = /\b(index|cache|thread|async|queue|partition|schema|complexity|O\(|latency|memory|transaction)\b/i.test(answer);

    const relevance = wordCount >= 10 ? 4 : wordCount > 0 ? 2 : 0;
    const technicalCorrectness = hasDepth ? 5 : wordCount >= 20 ? 3 : 1;
    const depth = hasDepth && wordCount >= 25 ? 5 : hasDepth ? 4 : 2;
    const ownership = hasOwnership ? 5 : 2;
    const starFormat = (hasSituationTask ? 2 : 0) + (hasOwnership ? 1 : 0) + (hasResult ? 2 : 0);

    const avg = (relevance + technicalCorrectness + depth + ownership + starFormat) / 5;

    let credibilityLevel: AdaptiveEvaluationResult["credibilityLevel"] = "Unsupported";
    let nextQuestionStrategy = "Clarify weak answer and ask for a concrete example.";

    if (avg >= 4.0) {
      credibilityLevel = "Strongly supported";
      nextQuestionStrategy = "Probe edge-case trade-offs or move to the next high-importance claim.";
    } else if (avg >= 2.8) {
      credibilityLevel = "Partially supported";
      nextQuestionStrategy = "Probe claim deeper: ask specifically about individual ownership and measurable impact.";
    } else if (avg >= 1.5) {
      credibilityLevel = "Weakly supported";
      nextQuestionStrategy = "Clarify weak answer: request specific architecture decisions and STAR outcome.";
    }

    return {
      claim,
      credibilityLevel,
      scores: {
        relevance,
        technicalCorrectness,
        depth,
        ownership,
        starFormat
      },
      rationale: `Evaluated ${wordCount} words against claim "${claim}". Ownership=${ownership}/5, Technical Depth=${depth}/5, STAR=${starFormat}/5.`,
      nextQuestionStrategy
    };
  }
}
