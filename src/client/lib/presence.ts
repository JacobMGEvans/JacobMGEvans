export type UserLocation = {
  id: string;
  lat: number;
  lng: number;
  name?: string;
  status?: string;
  affiliation?: string;
  lastSeen?: string;
  ping?: number;
  networkType?: string;
  sector?: string;
};

// Flip to `false` when re-enabling the Durable Object WebSocket presence path.
export const DISABLE_PRESENCE = true;
