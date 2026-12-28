import { useState, useEffect, useCallback } from "react";

const STORAGE_KEYS = {
  COLLECTION: "pokemon-collection",
  TRADES: "pokemon-trades",
};

// Debounce hook
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// Format currency
const fmt = (v) =>
  v ? `$${parseFloat(v).toFixed(2)}` : "—";

// Tabs
const TABS = ["Search", "Collection", "Trades"];


export default function PokemonTracker() {
  const [tab, setTab] = useState("Search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [collection, setCollection] = useState([]);
  const [trades, setTrades] = useState([]);
  const [tradeForm, setTradeForm] = useState({ friend: "", gave: "", received: "", date: "" });
  const [storageReady, setStorageReady] = useState(false);

  const debouncedQuery = useDebounce(query, 500);

  // Load from storage
  useEffect(() => {
    setCollection(JSON.parse(localStorage.getItem(STORAGE_KEYS.COLLECTION) || '[]'));
    setTrades(JSON.parse(localStorage.getItem(STORAGE_KEYS.TRADES) || '[]'));
    setStorageReady(true);
  }, []);

  // Save collection
  useEffect(() => {
    if (!storageReady) return;
    localStorage.setItem(STORAGE_KEYS.COLLECTION, JSON.stringify(collection));
  }, [collection, storageReady]);

  // Save trades
  useEffect(() => {
    if (!storageReady) return;
    localStorage.setItem(STORAGE_KEYS.TRADES, JSON.stringify(trades));
  }, [trades, storageReady]);

  // Search Pokemon TCG API
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(
      `https://api.pokemontcg.io/v2/cards?q=name:${encodeURIComponent(debouncedQuery)}*&pageSize=12&orderBy=-set.releaseDate`
    )
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setResults(d.data || []);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [debouncedQuery]);

  const addToCollection = (card) => {
    if (collection.find((c) => c.id === card.id)) return;
    setCollection((prev) => [
      ...prev,
      {
        id: card.id,
        name: card.name,
        set: card.set?.name || "",
        number: card.number,
        rarity: card.rarity || "Unknown",
        image: card.images?.small,
        price: card.cardmarket?.prices?.averageSellPrice || card.tcgplayer?.prices?.holofoil?.market || card.tcgplayer?.prices?.normal?.market || null,
        addedAt: new Date().toISOString(),
      },
    ]);
  };

  const removeFromCollection = (id) => {
    setCollection((prev) => prev.filter((c) => c.id !== id));
  };

  const isInCollection = (id) => collection.some((c) => c.id === id);

  const addTrade = () => {
    if (!tradeForm.friend || (!tradeForm.gave && !tradeForm.received)) return;
    setTrades((prev) => [
      { ...tradeForm, id: Date.now(), date: tradeForm.date || new Date().toISOString().split("T")[0] },
      ...prev,
    ]);
    setTradeForm({ friend: "", gave: "", received: "", date: "" });
  };

  const removeTrade = (id) => setTrades((prev) => prev.filter((t) => t.id !== id));

  const totalValue = collection.reduce((sum, c) => sum + (c.price || 0), 0);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logoRow}>
          <svg width="28" height="28" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="46" stroke="#1a1a1a" strokeWidth="8" />
            <line x1="4" y1="50" x2="96" y2="50" stroke="#1a1a1a" strokeWidth="8" />
            <circle cx="50" cy="50" r="14" stroke="#1a1a1a" strokeWidth="8" fill="white" />
          </svg>
          <h1 style={styles.title}>Cardex</h1>
        </div>
        <p style={styles.subtitle}>Pokémon Card Tracker</p>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              ...styles.tab,
              ...(tab === t ? styles.tabActive : {}),
            }}
          >
            {t}
            {t === "Collection" && collection.length > 0 && (
              <span style={styles.badge}>{collection.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Search Tab */}
      {tab === "Search" && (
        <div style={styles.panel}>
          <div style={styles.searchBox}>
            <svg style={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search for a Pokémon card..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={styles.searchInput}
            />
            {query && (
              <button onClick={() => setQuery("")} style={styles.clearBtn}>✕</button>
            )}
          </div>

          {loading && (
            <div style={styles.loadingRow}>
              <div style={styles.spinner} />
              <span style={{ color: "#888", fontSize: 14 }}>Searching...</span>
            </div>
          )}

          {!loading && results.length === 0 && debouncedQuery.length >= 2 && (
            <p style={styles.emptyText}>No cards found for "{debouncedQuery}"</p>
          )}

          {!loading && results.length === 0 && debouncedQuery.length < 2 && (
            <p style={styles.emptyText}>Type a Pokémon name to search cards</p>
          )}

          <div style={styles.cardGrid}>
            {results.map((card) => {
              const inCol = isInCollection(card.id);
              const price =
                card.cardmarket?.prices?.averageSellPrice ||
                card.tcgplayer?.prices?.holofoil?.market ||
                card.tcgplayer?.prices?.normal?.market ||
                null;
              return (
                <div key={card.id} style={styles.resultCard}>
                  <img
                    src={card.images?.small}
                    alt={card.name}
                    style={styles.cardImg}
                    loading="lazy"
                  />
                  <div style={styles.cardInfo}>
                    <span style={styles.cardName}>{card.name}</span>
                    <span style={styles.cardSet}>{card.set?.name}</span>
                    <div style={styles.cardMeta}>
                      <span style={styles.cardRarity}>{card.rarity || "—"}</span>
                      <span style={styles.cardPrice}>{fmt(price)}</span>
                    </div>
                    <button
                      onClick={() => !inCol && addToCollection(card)}
                      style={{
                        ...styles.addBtn,
                        ...(inCol ? styles.addBtnDisabled : {}),
                      }}
                      disabled={inCol}
                    >
                      {inCol ? "✓ Added" : "+ Add"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Collection Tab */}
      {tab === "Collection" && (
        <div style={styles.panel}>
          {collection.length > 0 && (
            <div style={styles.statsRow}>
              <div style={styles.stat}>
                <span style={styles.statLabel}>Cards</span>
                <span style={styles.statValue}>{collection.length}</span>
              </div>
              <div style={styles.stat}>
                <span style={styles.statLabel}>Est. Value</span>
                <span style={styles.statValue}>{fmt(totalValue)}</span>
              </div>
            </div>
          )}

          {collection.length === 0 && (
            <div style={styles.emptyState}>
              <p style={styles.emptyText}>Your collection is empty</p>
              <p style={{ color: "#aaa", fontSize: 13 }}>Search and add cards to start tracking</p>
            </div>
          )}

          <div style={styles.collectionList}>
            {collection.map((card) => (
              <div key={card.id} style={styles.collectionRow}>
                <img src={card.image} alt={card.name} style={styles.collectionImg} />
                <div style={styles.collectionInfo}>
                  <span style={styles.cardName}>{card.name}</span>
                  <span style={styles.cardSet}>{card.set} · #{card.number}</span>
                  <span style={styles.cardRarity}>{card.rarity}</span>
                </div>
                <div style={styles.collectionRight}>
                  <span style={styles.collectionPrice}>{fmt(card.price)}</span>
                  <button
                    onClick={() => removeFromCollection(card.id)}
                    style={styles.removeBtn}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trades Tab */}
      {tab === "Trades" && (
        <div style={styles.panel}>
          <div style={styles.tradeFormBox}>
            <h3 style={styles.sectionTitle}>Log a Trade</h3>
            <div style={styles.tradeFields}>
              <input
                placeholder="Friend's name"
                value={tradeForm.friend}
                onChange={(e) => setTradeForm((f) => ({ ...f, friend: e.target.value }))}
                style={styles.tradeInput}
              />
              <input
                placeholder="Card(s) you gave"
                value={tradeForm.gave}
                onChange={(e) => setTradeForm((f) => ({ ...f, gave: e.target.value }))}
                style={styles.tradeInput}
              />
              <input
                placeholder="Card(s) you received"
                value={tradeForm.received}
                onChange={(e) => setTradeForm((f) => ({ ...f, received: e.target.value }))}
                style={styles.tradeInput}
              />
              <input
                type="date"
                value={tradeForm.date}
                onChange={(e) => setTradeForm((f) => ({ ...f, date: e.target.value }))}
                style={styles.tradeInput}
              />
            </div>
            <button onClick={addTrade} style={styles.logBtn}>Log Trade</button>
          </div>

          {trades.length === 0 && (
            <p style={{ ...styles.emptyText, marginTop: 32 }}>No trades logged yet</p>
          )}

          <div style={styles.tradeList}>
            {trades.map((t) => (
              <div key={t.id} style={styles.tradeRow}>
                <div style={styles.tradeHeader}>
                  <span style={styles.tradeFriend}>{t.friend}</span>
                  <span style={styles.tradeDate}>{t.date}</span>
                </div>
                <div style={styles.tradeDetails}>
                  {t.gave && (
                    <div style={styles.tradeDir}>
                      <span style={styles.tradeDirLabel}>Gave</span>
                      <span style={styles.tradeDirValue}>{t.gave}</span>
                    </div>
                  )}
                  {t.received && (
                    <div style={styles.tradeDir}>
                      <span style={{ ...styles.tradeDirLabel, color: "#2d8a4e" }}>Got</span>
                      <span style={styles.tradeDirValue}>{t.received}</span>
                    </div>
                  )}
                </div>
                <button onClick={() => removeTrade(t.id)} style={styles.removeBtn}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Styles ── */
const styles = {
  container: {
    fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
    maxWidth: 520,
    margin: "0 auto",
    padding: "24px 16px",
    color: "#1a1a1a",
    minHeight: "100vh",
  },
  header: {
    marginBottom: 28,
  },
  logoRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: "-0.5px",
    margin: 0,
  },
  subtitle: {
    fontSize: 13,
    color: "#888",
    marginTop: 4,
    letterSpacing: "0.5px",
    textTransform: "uppercase",
  },
  tabs: {
    display: "flex",
    gap: 0,
    borderBottom: "1.5px solid #e5e5e5",
    marginBottom: 20,
  },
  tab: {
    background: "none",
    border: "none",
    padding: "10px 18px",
    fontSize: 14,
    fontWeight: 500,
    color: "#999",
    cursor: "pointer",
    borderBottom: "2px solid transparent",
    marginBottom: "-1.5px",
    transition: "all 0.15s",
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontFamily: "inherit",
  },
  tabActive: {
    color: "#1a1a1a",
    borderBottomColor: "#1a1a1a",
  },
  badge: {
    background: "#1a1a1a",
    color: "#fff",
    fontSize: 11,
    fontWeight: 600,
    borderRadius: 10,
    padding: "1px 7px",
    lineHeight: "18px",
  },
  panel: {},
  searchBox: {
    position: "relative",
    marginBottom: 20,
  },
  searchIcon: {
    position: "absolute",
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 40px 12px 42px",
    fontSize: 15,
    border: "1.5px solid #e0e0e0",
    borderRadius: 10,
    outline: "none",
    background: "#fafafa",
    fontFamily: "inherit",
    transition: "border-color 0.15s",
  },
  clearBtn: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    fontSize: 16,
    color: "#aaa",
    cursor: "pointer",
    padding: 4,
  },
  loadingRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    justifyContent: "center",
    padding: 32,
  },
  spinner: {
    width: 18,
    height: 18,
    border: "2px solid #e0e0e0",
    borderTopColor: "#1a1a1a",
    borderRadius: "50%",
    animation: "spin 0.6s linear infinite",
  },
  emptyText: {
    textAlign: "center",
    color: "#999",
    fontSize: 14,
    padding: "24px 0",
  },
  cardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: 14,
  },
  resultCard: {
    background: "#fff",
    border: "1.5px solid #efefef",
    borderRadius: 12,
    overflow: "hidden",
    transition: "box-shadow 0.15s",
  },
  cardImg: {
    width: "100%",
    display: "block",
    borderBottom: "1px solid #f0f0f0",
  },
  cardInfo: {
    padding: "10px 12px 12px",
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  cardName: {
    fontWeight: 600,
    fontSize: 14,
    lineHeight: 1.3,
  },
  cardSet: {
    fontSize: 12,
    color: "#888",
  },
  cardMeta: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  cardRarity: {
    fontSize: 11,
    color: "#aaa",
    textTransform: "uppercase",
    letterSpacing: "0.3px",
  },
  cardPrice: {
    fontSize: 14,
    fontWeight: 600,
    color: "#2d8a4e",
  },
  addBtn: {
    marginTop: 8,
    padding: "7px 0",
    fontSize: 13,
    fontWeight: 600,
    border: "1.5px solid #1a1a1a",
    borderRadius: 8,
    background: "#1a1a1a",
    color: "#fff",
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  },
  addBtnDisabled: {
    background: "#f5f5f5",
    color: "#aaa",
    borderColor: "#e5e5e5",
    cursor: "default",
  },
  statsRow: {
    display: "flex",
    gap: 16,
    marginBottom: 24,
  },
  stat: {
    flex: 1,
    background: "#fafafa",
    border: "1.5px solid #efefef",
    borderRadius: 10,
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  statLabel: {
    fontSize: 11,
    color: "#999",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  statValue: {
    fontSize: 22,
    fontWeight: 700,
  },
  emptyState: {
    textAlign: "center",
    padding: "40px 0",
  },
  collectionList: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  collectionRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "10px 12px",
    background: "#fff",
    border: "1.5px solid #efefef",
    borderRadius: 10,
  },
  collectionImg: {
    width: 52,
    height: "auto",
    borderRadius: 6,
  },
  collectionInfo: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  collectionRight: {
    textAlign: "right",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 6,
  },
  collectionPrice: {
    fontSize: 15,
    fontWeight: 700,
    color: "#2d8a4e",
  },
  removeBtn: {
    background: "none",
    border: "none",
    color: "#ccc",
    fontSize: 12,
    cursor: "pointer",
    padding: 0,
    fontFamily: "inherit",
    transition: "color 0.15s",
  },
  tradeFormBox: {
    background: "#fafafa",
    border: "1.5px solid #efefef",
    borderRadius: 12,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 600,
    margin: "0 0 14px",
  },
  tradeFields: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  tradeInput: {
    padding: "10px 14px",
    fontSize: 14,
    border: "1.5px solid #e5e5e5",
    borderRadius: 8,
    outline: "none",
    fontFamily: "inherit",
    background: "#fff",
  },
  logBtn: {
    marginTop: 14,
    width: "100%",
    padding: "11px 0",
    fontSize: 14,
    fontWeight: 600,
    border: "none",
    borderRadius: 8,
    background: "#1a1a1a",
    color: "#fff",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  tradeList: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    marginTop: 20,
  },
  tradeRow: {
    padding: "14px 16px",
    background: "#fff",
    border: "1.5px solid #efefef",
    borderRadius: 10,
  },
  tradeHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  tradeFriend: {
    fontWeight: 600,
    fontSize: 14,
  },
  tradeDate: {
    fontSize: 12,
    color: "#aaa",
  },
  tradeDetails: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginBottom: 8,
  },
  tradeDir: {
    display: "flex",
    gap: 10,
    alignItems: "baseline",
  },
  tradeDirLabel: {
    fontSize: 11,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.3px",
    color: "#c44",
    minWidth: 36,
  },
  tradeDirValue: {
    fontSize: 14,
    color: "#444",
  },
};
