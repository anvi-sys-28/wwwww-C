export interface BroadcastConfig {
  defaultDuration: number;       // 3600ms total
  entranceDuration: number;      // 500ms
  brandingDuration: number;      // 700ms (cumulative 1200ms)
  announcementDuration: number;  // 1000ms (cumulative 2200ms)
  holdDuration: number;          // 800ms (cumulative 3000ms)
  exitDuration: number;          // 600ms (cumulative 3600ms)
  colors: {
    primaryYellow: string;       // #FFD600
    gold: string;                // #F5B800
    mutedGold: string;           // #9B761A
    metallicWhite: string;       // #FFFFFF
    background: string;          // #080808
    secondaryBackground: string; // #111111
  };
}

export const BROADCAST_CONFIG: BroadcastConfig = {
  defaultDuration: 3600,
  entranceDuration: 500,
  brandingDuration: 700,
  announcementDuration: 1000,
  holdDuration: 800,
  exitDuration: 600,
  colors: {
    primaryYellow: '#FFD600',
    gold: '#F5B800',
    mutedGold: '#9B761A',
    metallicWhite: '#FFFFFF',
    background: '#080808',
    secondaryBackground: '#111111',
  },
};
