import { useEffect, useState, useCallback } from "react";
import { fetchPlayers, fetchPlayerByCharacterAndRealm, updatePlayerStatus, requestAiSummary } from "../api";
import { type PlayerResponse, PlayerStatus, type PlayerFilter } from "../types";
import { STATUS_LABELS, STATUS_BADGE, CLASS_COLORS, CLASS_ICONS, DISCOVERY_SOURCE_LABELS, DEFAULT_PAGE_SIZE, gameName, isTierCleared, parseUtc, formatAge } from "../constants";
import FilterBar from "../components/FilterBar";
import PlayerDetailModal from "../components/PlayerDetailModal";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

function filterToUrl(filter: PlayerFilter): string {
    const params = new URLSearchParams();
    if (filter.statuses && filter.statuses.length > 0) {
        filter.statuses.forEach((s) => params.append("status", String(s)));
    }
    if (filter.classes && filter.classes.length > 0) {
        filter.classes.forEach((c) => params.append("class", c));
    }
    if (filter.minItemLevel !== undefined) {
        params.set("minItemLevel", String(filter.minItemLevel));
    }
    if (filter.minMythicKills !== undefined) {
        params.set("minMythicKills", String(filter.minMythicKills));
    }
    if (filter.limit) params.set("limit", String(filter.limit));
    if (filter.offset) params.set("offset", String(filter.offset));
    const queryStr = params.toString();
    return queryStr ? `/?${queryStr}` : "/";
}

function urlToFilter(): PlayerFilter {
    const params = new URLSearchParams(window.location.search);
    const filter: PlayerFilter = { limit: PAGE_SIZE, offset: 0 };

    const statuses = params.getAll("status").map((s) => Number(s) as PlayerStatus);
    if (statuses.length > 0) filter.statuses = statuses;

    const classes = params.getAll("class");
    if (classes.length > 0) filter.classes = classes;

    const minItemLevel = params.get("minItemLevel");
    if (minItemLevel) filter.minItemLevel = parseFloat(minItemLevel);

    const minMythicKills = params.get("minMythicKills");
    if (minMythicKills) filter.minMythicKills = parseInt(minMythicKills, 10);

    const limit = params.get("limit");
    if (limit) filter.limit = parseInt(limit, 10);

    const offset = params.get("offset");
    if (offset) filter.offset = parseInt(offset, 10);

    return filter;
}

export default function Dashboard({ initialRealmSlug, initialCharacterName }: { initialRealmSlug?: string; initialCharacterName?: string }) {
    const [players, setPlayers] = useState<PlayerResponse[]>([]);
    const [playerFilter, setPlayerFilter] = useState<PlayerFilter>(() => urlToFilter());
    const [loading, setLoading] = useState(true);
    const [selectedPlayer, setSelectedPlayer] = useState<PlayerResponse | null>(null);
    const [aiLoading, setAiLoading] = useState(false);

    const pageSize = playerFilter.limit ?? PAGE_SIZE;
    const offset = playerFilter.offset ?? 0;

    const reload = () => {
        setLoading(true);
        fetchPlayers(playerFilter)
            .then(setPlayers)
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const handleFilterChange = (next: PlayerFilter) => {
        const updated = { ...next, limit: next.limit ?? PAGE_SIZE, offset: 0 };
        setPlayerFilter(updated);
        window.history.pushState(null, "", filterToUrl(updated));
    };

    const goToPage = (offset: number) => {
        const updated = { ...playerFilter, offset };
        setPlayerFilter(updated);
        window.history.pushState(null, "", filterToUrl(updated));
    };

    // Open a player modal and update the URL
    const openPlayer = useCallback((player: PlayerResponse) => {
        setSelectedPlayer(player);
        window.history.pushState(null, "", `/${player.realmSlug}/${encodeURIComponent(player.characterName)}`);
    }, []);

    const closeModal = useCallback(() => {
        setSelectedPlayer(null);
        window.history.pushState(null, "", "/");
    }, []);

    // Handle browser back/forward
    useEffect(() => {
        const onPopState = () => {
            const newFilter = urlToFilter();
            setPlayerFilter(newFilter);

            const match = window.location.pathname.match(/^\/([a-z0-9-]+)\/([^/]+)$/);
            if (match) {
                const realmSlug = match[1];
                const characterName = decodeURIComponent(match[2]);
                const existing = players.find((p) => p.realmSlug.toLowerCase() === realmSlug.toLowerCase() && p.characterName.toLowerCase() === characterName.toLowerCase());
                if (existing) {
                    setSelectedPlayer(existing);
                } else {
                    fetchPlayerByCharacterAndRealm(realmSlug, characterName).then(setSelectedPlayer).catch(console.error);
                }
            } else {
                setSelectedPlayer(null);
            }
        };
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, [players]);

    // On first load, check if URL has a player ID to deep-link into
    useEffect(() => {
        if (initialRealmSlug && initialCharacterName) {
            fetchPlayerByCharacterAndRealm(initialRealmSlug, initialCharacterName).then(setSelectedPlayer).catch(console.error);
        }
    }, [initialRealmSlug, initialCharacterName]);

    useEffect(() => {
        fetchPlayers(playerFilter)
            .then(setPlayers)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [playerFilter]);

    const handleStatusChange = async (realmSlug: string, characterName: string, status: PlayerStatus) => {
        try {
            const updated = await updatePlayerStatus(realmSlug, characterName, status);
            setPlayers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            setSelectedPlayer((current) => (current?.id === updated.id ? updated : current));
        } catch (e) {
            console.error(e);
        }
    };

    const handleRequestAi = async () => {
        if (!selectedPlayer) return;
        setAiLoading(true);
        try {
            const updated = await requestAiSummary(selectedPlayer.id);
            setPlayers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            setSelectedPlayer((current) => (current?.id === updated.id ? updated : current));
        } catch (e) {
            console.error(e);
        } finally {
            setAiLoading(false);
        }
    };

    return (
        <>
            {/* Filter bar */}
            <FilterBar filter={playerFilter} onChange={handleFilterChange} onRefresh={reload} />

            {/* Cards */}
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                </div>
            ) : (
                <div className="player-grid">
                    {players.map((p) => {
                        const classKey = p.class?.toLowerCase() ?? "";
                        const classColor = CLASS_COLORS[classKey] ?? "#fff";
                        const cleared = isTierCleared(p.currentTierMythicKillCount, p.trackedRaidTotalBosses);
                        const pct = p.trackedRaidTotalBosses > 0 ? Math.min(100, (p.currentTierMythicKillCount / p.trackedRaidTotalBosses) * 100) : 0;
                        return (
                            <div
                                key={p.id}
                                className={`player-card${cleared ? " is-cleared" : ""}`}
                                style={{ "--class-color": classColor } as React.CSSProperties}
                                role="button"
                                tabIndex={0}
                                onClick={() => openPlayer(p)}
                                onKeyDown={(e) => {
                                    if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                                        e.preventDefault();
                                        openPlayer(p);
                                    }
                                }}
                            >
                                <div className="d-flex align-items-start gap-2">
                                    {CLASS_ICONS[classKey] && <img src={CLASS_ICONS[classKey]} alt={p.class} style={{ width: 32, height: 32, borderRadius: 6 }} />}
                                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                                        <div className="player-card-name" style={{ color: classColor }}>
                                            {gameName(p.characterName, p.realm)}
                                        </div>
                                        <div className="player-card-meta">
                                            {p.class} &middot; {p.itemLevel.toFixed(1)} iLvl
                                        </div>
                                    </div>
                                    <span className={`status-badge ${STATUS_BADGE[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                                </div>

                                {p.trackedRaidTotalBosses > 0 ? (
                                    <div className={`prog${cleared ? " is-cleared" : ""}`}>
                                        <div className="prog-label">
                                            <span>
                                                Mythic{" "}
                                                {cleared && (
                                                    <span className="cleared-chip" title="Tier cleared">
                                                        ✓ Cleared
                                                    </span>
                                                )}
                                            </span>
                                            <span className="prog-value">
                                                {p.currentTierMythicKillCount}/{p.trackedRaidTotalBosses}
                                            </span>
                                        </div>
                                        <div className="prog-track" aria-hidden="true">
                                            <div className="prog-fill" style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="player-card-meta">No progression data</div>
                                )}

                                <div className="d-flex flex-wrap gap-1">
                                    {p.sources?.map((source) => (
                                        <span key={source} className="source-badge">
                                            {DISCOVERY_SOURCE_LABELS[source] ?? "Other"}
                                        </span>
                                    ))}
                                </div>

                                <div className="d-flex align-items-center justify-content-between player-card-meta">
                                    <span>
                                        {parseUtc(p.updatedAt).toLocaleString(undefined, {
                                            year: "numeric",
                                            month: "2-digit",
                                            day: "2-digit",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            hour12: false,
                                        })}
                                    </span>
                                    <span className="age" title="Time since last update">
                                        {formatAge(parseUtc(p.updatedAt)).map((part) => (
                                            <span key={part.unit} className={`age-${part.unit}`}>
                                                {part.value}
                                                {part.unit}
                                            </span>
                                        ))}
                                    </span>
                                </div>

                                <div className="d-flex gap-2" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        type="button"
                                        className={`action-btn interested${p.status === PlayerStatus.Interested ? " active" : ""}`}
                                        aria-pressed={p.status === PlayerStatus.Interested}
                                        onClick={() => handleStatusChange(p.realmSlug, p.characterName, p.status === PlayerStatus.Interested ? PlayerStatus.New : PlayerStatus.Interested)}
                                    >
                                        Interested
                                    </button>
                                    <button
                                        type="button"
                                        className={`action-btn not-interested${p.status === PlayerStatus.NotInterested ? " active" : ""}`}
                                        aria-pressed={p.status === PlayerStatus.NotInterested}
                                        onClick={() =>
                                            handleStatusChange(p.realmSlug, p.characterName, p.status === PlayerStatus.NotInterested ? PlayerStatus.New : PlayerStatus.NotInterested)
                                        }
                                    >
                                        Not interested
                                    </button>
                                </div>
                            </div>
                        );
                    })}

                    {players.length === 0 && <p className="text-center text-muted mt-3" style={{ gridColumn: "1 / -1" }}>No players found</p>}
                </div>
            )}

            {/* Pagination */}
            {!loading && (
                <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
                    <button className="btn btn-sm btn-outline-secondary" disabled={offset === 0} onClick={() => goToPage(Math.max(0, offset - pageSize))}>
                        &laquo; Previous
                    </button>
                    <span className="text-muted small">Page {Math.floor(offset / pageSize) + 1}</span>
                    {players.length >= pageSize && (
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => goToPage(offset + pageSize)}>
                            Next &raquo;
                        </button>
                    )}
                </div>
            )}
            {/* Player detail modal */}
            {selectedPlayer && (
                <PlayerDetailModal
                    key={selectedPlayer.id}
                    player={selectedPlayer}
                    aiLoading={aiLoading}
                    onClose={closeModal}
                    onStatusChange={handleStatusChange}
                    onRequestAi={handleRequestAi}
                    onPlayerUpdated={(updated) => {
                        setPlayers((current) => current.map((player) => (player.id === updated.id ? updated : player)));
                        setSelectedPlayer((current) => (current?.id === updated.id ? updated : current));
                    }}
                />
            )}
        </>
    );
}
