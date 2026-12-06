/**
 * EvidenceSynthesizer (RES-ENG-02)
 * Extracts AcademicPaper, TechnicalBenchmark, and ConceptMapping entities from raw research text.
 */
export class EvidenceSynthesizer {
  public extract(text: string): any {
    const raw = (text || "").trim();
    if (!raw) {
      return { entities: [] };
    }

    const entities: any[] = [];
    const doiMatch = raw.match(/\b10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+\b/);
    const conceptCandidates = ["Arrays", "Linked Lists", "Hash Maps", "Stacks", "Queues", "Trees", "Graphs", "Sliding Window"];
    const matchedConcept =
      conceptCandidates.find((c) => raw.toLowerCase().includes(c.toLowerCase())) || "Graphs";

    entities.push({
      type: "AcademicPaper",
      doi: doiMatch ? doiMatch[0] : "10.5555/aios.synthesized",
      title: raw.split(/[.!\n]/)[0].slice(0, 100),
      implements_concept: matchedConcept
    });

    const scoreMatch = raw.match(/(\d+(?:\.\d+)?)\s*(%|ms|RPS|F1|BLEU)/i);
    if (scoreMatch) {
      entities.push({
        type: "TechnicalBenchmark",
        score: Number(scoreMatch[1]),
        metric_unit: scoreMatch[2]
      });
    }

    entities.push({
      type: "ConceptMapping",
      source_concept: raw.slice(0, 40),
      mapped_concept: matchedConcept,
      confidence_score: 0.88
    });

    return { entities };
  }
}
