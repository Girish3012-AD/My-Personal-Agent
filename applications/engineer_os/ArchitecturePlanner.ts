/**
 * ArchitecturePlanner (ENG-ENG-01)
 * Parses natural-language system requirements and outputs topology, modules, and design patterns.
 */
export class ArchitecturePlanner {
  public parseRequirements(requirements: string): any {
    const text = (requirements || "").toLowerCase();
    const isMicroservices =
      text.includes("microservice") ||
      text.includes("scale") ||
      text.includes("distributed") ||
      text.includes("high availability");
    const isEventDriven = text.includes("stream") || text.includes("event") || text.includes("kafka") || text.includes("realtime");

    const modules = ["Core", "API", "Database"];
    if (isMicroservices) {
      modules.push("API Gateway", "Service Discovery", "Circuit Breaker");
    }
    if (isEventDriven) {
      modules.push("Event Broker", "Stream Consumer");
    }
    if (text.includes("auth") || text.includes("user") || text.includes("security")) {
      modules.push("Identity & Auth Service");
    }
    if (text.includes("cache") || text.includes("fast") || text.includes("latency")) {
      modules.push("Distributed Cache (Redis)");
    }

    return {
      architecture: isMicroservices ? "Microservices" : isEventDriven ? "Event-Driven" : "Monolith",
      modules,
      patterns: isMicroservices
        ? ["API Gateway", "Circuit Breaker", "Saga / Outbox"]
        : ["Layered Architecture", "Repository Pattern"],
      estimatedTier: isMicroservices ? "Enterprise / High-Scale" : "Standard / Rapid MVP"
    };
  }
}
