import { PlayerStatus } from "./types";

export const STATUS_LABELS: Record<PlayerStatus, string> = {
    [PlayerStatus.New]: "New",
    [PlayerStatus.Interested]: "Interested",
    [PlayerStatus.Contacted]: "Contacted",
    [PlayerStatus.Declined]: "Declined",
    [PlayerStatus.Blacklisted]: "Blacklisted",
    [PlayerStatus.NotInterested]: "Not interested",
};

export const STATUS_BADGE: Record<PlayerStatus, string> = {
    [PlayerStatus.New]: "status-new",
    [PlayerStatus.Interested]: "status-interested",
    [PlayerStatus.Contacted]: "status-contacted",
    [PlayerStatus.Declined]: "status-declined",
    [PlayerStatus.Blacklisted]: "status-blacklisted",
    [PlayerStatus.NotInterested]: "status-not-interested",
};

export const PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;
export const DEFAULT_PAGE_SIZE = 24;

/** In-game notation, e.g. Name-Realm (spaces and apostrophes are dropped from realm names). */
export function gameName(characterName: string, realm: string): string {
    return `${characterName}-${realm.replace(/[\s']/g, "")}`;
}

/** The API returns UTC timestamps without a zone suffix; treat them as UTC rather than local time. */
export function parseUtc(value: string): Date {
    return new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`);
}

export interface AgePart {
    value: number;
    unit: "w" | "d" | "h";
}

/** Under a week: days + hours (1d 4h). A week or more: weeks + leftover days (2w 4d). Under a day: hours only. */
export function formatAge(from: Date, now: Date = new Date()): AgePart[] {
    const totalHours = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 3_600_000));
    const totalDays = Math.floor(totalHours / 24);
    if (totalDays >= 7) {
        const parts: AgePart[] = [{ value: Math.floor(totalDays / 7), unit: "w" }];
        if (totalDays % 7 > 0) parts.push({ value: totalDays % 7, unit: "d" });
        return parts;
    }
    if (totalDays >= 1) {
        const parts: AgePart[] = [{ value: totalDays, unit: "d" }];
        if (totalHours % 24 > 0) parts.push({ value: totalHours % 24, unit: "h" });
        return parts;
    }
    return [{ value: totalHours, unit: "h" }];
}

/** A tier counts as cleared when every boss of that tier is down. The boss count differs per tier. */
export function isTierCleared(killed: number, total: number): boolean {
    return total > 0 && killed >= total;
}

export const DISCOVERY_SOURCE_LABELS: Record<number, string> = {
    0: "WoWProgress",
    1: "Raider.IO",
    2: "Manual",
};

export const CLASS_COLORS: Record<string, string> = {
    "death knight": "#C41F3B",
    "demon hunter": "#A330C9",
    druid: "#FF7D0A",
    evoker: "#33937F",
    hunter: "#ABD473",
    mage: "#69CCF0",
    monk: "#00FF96",
    paladin: "#F58CBA",
    priest: "#FFFFFF",
    rogue: "#FFF569",
    shaman: "#0070DE",
    warlock: "#9482C9",
    warrior: "#C79C6E",
};

export const CLASS_ICONS: Record<string, string> = {
    "death knight": "https://render.worldofwarcraft.com/eu/icons/56/classicon_deathknight.jpg",
    deathknight: "https://render.worldofwarcraft.com/eu/icons/56/classicon_deathknight.jpg",
    "demon hunter": "https://render.worldofwarcraft.com/eu/icons/56/classicon_demonhunter.jpg",
    druid: "https://render.worldofwarcraft.com/eu/icons/56/classicon_druid.jpg",
    evoker: "https://render.worldofwarcraft.com/eu/icons/56/classicon_evoker.jpg",
    hunter: "https://render.worldofwarcraft.com/eu/icons/56/classicon_hunter.jpg",
    mage: "https://render.worldofwarcraft.com/eu/icons/56/classicon_mage.jpg",
    monk: "https://render.worldofwarcraft.com/eu/icons/56/classicon_monk.jpg",
    paladin: "https://render.worldofwarcraft.com/eu/icons/56/classicon_paladin.jpg",
    priest: "https://render.worldofwarcraft.com/eu/icons/56/classicon_priest.jpg",
    rogue: "https://render.worldofwarcraft.com/eu/icons/56/classicon_rogue.jpg",
    shaman: "https://render.worldofwarcraft.com/eu/icons/56/classicon_shaman.jpg",
    warlock: "https://render.worldofwarcraft.com/eu/icons/56/classicon_warlock.jpg",
    warrior: "https://render.worldofwarcraft.com/eu/icons/56/classicon_warrior.jpg",
};
