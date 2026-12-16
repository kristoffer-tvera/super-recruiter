export const PlayerStatus = {
    New: 0,
    Interested: 1,
    Contacted: 2,
    Declined: 3,
    Blacklisted: 4,
    NotInterested: 5,
} as const;

export type PlayerStatus = (typeof PlayerStatus)[keyof typeof PlayerStatus];

export interface PlayerResponse {
    id: number;
    characterName: string;
    class: string;
    realm: string;
    realmSlug: string;
    itemLevel: number;
    lastUpdated: string;
    characterUrl: string;
    battleTag?: string;
    bio?: string;
    languages?: string;
    specsPlaying?: string;
    guildHistory: string[];
    sources: number[];
    raiderIoSummary?: string;
    warcraftLogsSummary?: string;
    geminiTake?: string;
    enrichedAt?: string;
    geminiGeneratedAt?: string;
    status: PlayerStatus;
    discordMessageId?: number;
    discordChannelId?: number;
    currentTierMythicKillCount: number;
    trackedRaidTotalBosses: number;
    createdAt: string;
    updatedAt: string;
}

export interface SourceSnapshot {
    schemaVersion: number;
    data?: unknown;
    fetchedAt?: string;
    lastAttemptAt: string;
    outcome: string;
    error?: string;
}

export interface PlayerEnrichmentResponse {
    raiderIo?: SourceSnapshot;
    warcraftLogs?: SourceSnapshot;
    wowProgress?: SourceSnapshot;
    battleNet?: SourceSnapshot;
}

export interface PlayerEnrichmentRefreshResponse {
    player: PlayerResponse;
    enrichment: PlayerEnrichmentResponse;
}

export interface PlayerFilter {
    statuses?: PlayerStatus[];
    classes?: string[];
    minItemLevel?: number;
    minMythicKills?: number;
    limit?: number;
    offset?: number;
}

export interface AdminConfig {
    bossKills: number;
    trackedRaid: string;
    acceptedClasses: string[];
}

export const WOW_CLASSES = ["Death Knight", "Demon Hunter", "Druid", "Evoker", "Hunter", "Mage", "Monk", "Paladin", "Priest", "Rogue", "Shaman", "Warlock", "Warrior"] as const;

export const ALL_STATUS_VALUES = [PlayerStatus.New, PlayerStatus.Interested, PlayerStatus.Contacted, PlayerStatus.Declined, PlayerStatus.Blacklisted, PlayerStatus.NotInterested] as const;
