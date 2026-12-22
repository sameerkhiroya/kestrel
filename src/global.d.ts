/** Novus by Pendo agent, defined on window by the install snippet in src/routes/__root.tsx. */
interface PendoMetadata {
  id: string;
  [key: string]: unknown;
}

interface PendoOptions {
  visitor: PendoMetadata;
  account?: PendoMetadata;
  [key: string]: unknown;
}

interface PendoAgent {
  initialize(options: PendoOptions): void;
  identify(options: PendoOptions): void;
  clearSession(): void;
}

interface Window {
  pendo?: PendoAgent;
}
