import { WebSocket, WebSocketServer } from "ws";
import { EventEmitter } from "events";
import { TaskRouter } from "../../../engines/runtime/index.js";

/**
 * website/vscode_extension/src/proxy.js
 * Unified ESM BridgeProxy matching proxy.ts with TaskRouter integration.
 */
export class BridgeProxy extends EventEmitter {
  constructor() {
    super();
    this.wss = null;
    this.client = null;
    this.router = new TaskRouter();
  }

  start(portOrServer = 8080) {
    this.wss =
      typeof portOrServer === "number"
        ? new WebSocketServer({ port: portOrServer })
        : new WebSocketServer({ server: portOrServer });

    this.wss.on("connection", (ws) => {
      this.client = ws;
      ws.on("message", (message) => {
        try {
          const parsed = JSON.parse(message.toString());
          this.emit("message_received", parsed);
        } catch {
          console.error("Invalid message format");
        }
      });
    });
  }

  streamToUI(payload) {
    if (this.client && this.client.readyState === WebSocket.OPEN) {
      this.client.send(
        JSON.stringify({
          type: "AIOS_STREAM_OUTPUT",
          payload
        })
      );
    }
  }

  stop() {
    if (this.wss) {
      this.wss.close();
    }
  }
}
