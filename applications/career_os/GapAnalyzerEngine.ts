/**
 * GapAnalyzerEngine (CAREER-ENG-02)
 * Performs delta comparison between User Profile schema and Job Description schema,
 * computes ATS match scores, and generates tailored interview questions (3 Behavioral + 2 Technical).
 */
export interface InterviewQuestionItem {
  id: string;
  type: "Behavioral" | "Technical";
  targetSkill: string;
  question: string;
  evaluationFocus: string;
}

export class GapAnalyzerEngine {
  public analyzeGaps(profileSkills: string[], requiredSkills: string[]): string[] {
    const normalizedProfile = new Set((profileSkills || []).map((s) => s.toLowerCase().trim()));
    const gaps = (requiredSkills || []).filter((skill) => !normalizedProfile.has(skill.toLowerCase().trim()));
    console.log(`[CareerOS] Found ${gaps.length} skill gaps:`, gaps);
    return gaps;
  }

  public analyzeDetailedMatch(profileSkills: string[], requiredSkills: string[]) {
    const gaps = this.analyzeGaps(profileSkills, requiredSkills);
    const total = Math.max(1, (requiredSkills || []).length);
    const matchedCount = total - gaps.length;
    const matchPercent = Math.round((matchedCount / total) * 100);

    return {
      matchPercent,
      matchedSkills: (requiredSkills || []).filter((s) => !gaps.includes(s)),
      missingSkills: gaps,
      interviewQuestions: this.generateTailoredQuestions(profileSkills, requiredSkills)
    };
  }

  /**
   * Generates exactly 3 Behavioral questions and 2 Technical questions tailored to the profile & JD.
   */
  public generateTailoredQuestions(profileSkills: string[], requiredSkills: string[]): InterviewQuestionItem[] {
    const gaps = this.analyzeGaps(profileSkills, requiredSkills);
    const matched = (requiredSkills || []).filter((s) => !gaps.includes(s));
    const primarySkill = matched[0] || profileSkills[0] || "Distributed Systems";
    const challengeSkill = gaps[0] || requiredSkills[1] || "System Scalability";
    const secondarySkill = matched[1] || requiredSkills[0] || "API Architecture";

    return [
      {
        id: "Q-BEH-1",
        type: "Behavioral",
        targetSkill: primarySkill,
        question: `Tell me about a time you owned a critical production deliverable involving ${primarySkill} under tight deadlines. How did you prioritize trade-offs?`,
        evaluationFocus: "Ownership, decision-making under constraints, and measurable STAR result."
      },
      {
        id: "Q-BEH-2",
        type: "Behavioral",
        targetSkill: "Technical Conflict Resolution",
        question: `Describe a disagreement you had with a teammate or tech lead over an architectural choice in ${secondarySkill}. How did you resolve it?`,
        evaluationFocus: "Collaboration, data-driven persuasion, and engineering maturity."
      },
      {
        id: "Q-BEH-3",
        type: "Behavioral",
        targetSkill: "Debugging & Root-Cause Problem Solving",
        question: `Walk me through the hardest production bug or performance bottleneck you diagnosed. What signals led you to the root cause?`,
        evaluationFocus: "Systematic debugging methodology and resilience."
      },
      {
        id: "Q-TECH-1",
        type: "Technical",
        targetSkill: primarySkill,
        question: `How would you architect a high-throughput ${primarySkill} pipeline to guarantee idempotency, low latency, and graceful failure recovery?`,
        evaluationFocus: `Deep hands-on mastery of ${primarySkill} internals and failure modes.`
      },
      {
        id: "Q-TECH-2",
        type: "Technical",
        targetSkill: challengeSkill,
        question: `The target role requires ${challengeSkill}. How would you design and benchmark a ${challengeSkill} layer when scaling 10x traffic?`,
        evaluationFocus: `Evaluates gap/stretch competency in ${challengeSkill}.`
      }
    ];
  }
}
