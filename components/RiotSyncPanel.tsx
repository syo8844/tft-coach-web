"use client";

import { useEffect, useState, type FormEvent } from "react";
import { RIOT_KEY_INACTIVE_MESSAGE } from "@/lib/site";

type League = {
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

type RecentMatch = {
  matchId: string;
  placement: number | null;
  level: number | null;
  goldLeft: number | null;
  lastRound: number | null;
  playedAt: string | null;
  traits: { name: string; units: number; tier: number }[];
  units: { name: string; stars: number }[];
};

type SyncSuccess = {
  ok: true;
  configured: true;
  fetchedAt: string;
  region: string;
  account: { gameName: string; tagLine: string };
  summoner: { level: number | null; profileIconId: number | null } | null;
  tierText: string;
  league: League | null;
  matchCount: number;
  matchIds: string[];
  recentMatches: RecentMatch[];
};

type SyncError = {
  ok: false;
  error?: string;
  hint?: string;
  code?: string;
};

type ConfigState = {
  configured: boolean;
  message: string;
} | null;

const REGIONS: { value: string; label: string }[] = [
  { value: "kr", label: "KR (한국)" },
  { value: "jp1", label: "JP (일본)" },
  { value: "na1", label: "NA (북미)" },
  { value: "euw1", label: "EUW (서유럽)" },
  { value: "sg2", label: "SG (동남아)" },
];

function formatPlayedAt(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function RiotSyncPanel() {
  const [riotId, setRiotId] = useState("");
  const [region, setRegion] = useState("kr");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SyncSuccess | null>(null);
  const [error, setError] = useState<{
    message: string;
    hint?: string;
    status: number;
  } | null>(null);
  const [config, setConfig] = useState<ConfigState>(null);

  // 서버에 RIOT_API_KEY 가 설정되어 있는지만 확인 (키 값은 내려오지 않음)
  useEffect(() => {
    let alive = true;
    fetch("/api/riot/sync", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { configured?: boolean; message?: string }) => {
        if (!alive) return;
        setConfig({
          configured: Boolean(data.configured),
          message: data.message || "",
        });
      })
      .catch(() => {
        if (alive) setConfig(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/riot/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ riotId: riotId.trim(), region }),
        cache: "no-store",
      });

      let data: SyncSuccess | SyncError | null = null;
      try {
        data = (await res.json()) as SyncSuccess | SyncError;
      } catch {
        data = null;
      }

      if (!res.ok || !data || data.ok !== true) {
        const err = (data || {}) as SyncError;
        setResult(null);
        setError({
          message:
            err.error ||
            `전적을 불러오지 못했어요. (HTTP ${res.status})`,
          hint: err.hint,
          status: res.status,
        });
        return;
      }

      setResult(data);
    } catch {
      setResult(null);
      setError({
        message:
          "서버 통신에 실패했어요. 네트워크 연결을 확인하고 잠시 뒤 다시 시도해 주세요.",
        status: 0,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const notConfigured = config !== null && config.configured === false;

  return (
    <div>
      <section className="card">
        <h2 className="card-title">
          라이엇 TFT 전적 연동
          <span className="meta">서버 전용 RIOT_API_KEY</span>
        </h2>

        {notConfigured && (
          <div className="notice-bar" role="status">
            <span>
              {config?.message || RIOT_KEY_INACTIVE_MESSAGE} — 키가 없어도 메타·스미치·초반템·도감은
              모두 정상 동작해요.
            </span>
          </div>
        )}

        <form className="riot-form" onSubmit={handleSubmit}>
          <div className="riot-row">
            <div>
              <label className="riot-label" htmlFor="riotIdInput">
                Riot ID (닉네임#태그)
              </label>
              <input
                id="riotIdInput"
                className="riot-input"
                type="text"
                value={riotId}
                onChange={(e) => setRiotId(e.target.value)}
                placeholder="예: Hide on bush#KR1"
                autoComplete="off"
                spellCheck={false}
                required
              />
            </div>
            <div>
              <label className="riot-label" htmlFor="riotRegionInput">
                서버
              </label>
              <select
                id="riotRegionInput"
                className="riot-select"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
              >
                {REGIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            className="btn primary riot-submit"
            type="submit"
            disabled={submitting || !riotId.trim()}
          >
            {submitting ? "전적 불러오는 중..." : "전적 불러오기"}
          </button>
        </form>

        <p className="riot-hint" style={{ marginTop: 10 }}>
          Riot ID는 서버에서 라이엇 API 조회에만 쓰이고 저장하지 않아요. API 키는
          서버 환경변수에서만 읽어 브라우저에 노출되지 않습니다.
        </p>

        {error && (
          <div className="riot-msg err" role="alert">
            <b>{error.message}</b>
            {error.hint && <div style={{ marginTop: 6 }}>{error.hint}</div>}
            {error.status === 503 && (
              <ul>
                <li>
                  Vercel 프로젝트 → <b>Settings</b> → <b>Environment Variables</b>
                </li>
                <li>
                  이름 <code>RIOT_API_KEY</code>, 값에 라이엇 개발자 키 입력
                </li>
                <li>
                  <b>Redeploy</b> 후 다시 시도
                </li>
              </ul>
            )}
          </div>
        )}

        {config !== null && config.configured && !result && !error && (
          <div className="riot-msg ok">
            서버에 RIOT_API_KEY가 설정되어 있어요. Riot ID를 입력하면 최근 TFT 전적을
            불러옵니다.
          </div>
        )}

        {result && (
          <div className="riot-result" aria-live="polite">
            <div className="riot-card">
              <h3>계정</h3>
              <div className="riot-id-line">
                {result.account.gameName}#{result.account.tagLine}
              </div>
              <div className="riot-sub">
                {result.tierText}
                {result.summoner?.level != null
                  ? ` · 소환사 Lv.${result.summoner.level}`
                  : ""}
              </div>
              {result.league && (
                <div className="riot-metrics">
                  <div className="riot-metric">
                    <div className="k">티어</div>
                    <div className="v">
                      {result.league.tier} {result.league.rank}
                    </div>
                  </div>
                  <div className="riot-metric">
                    <div className="k">LP</div>
                    <div className="v">{result.league.leaguePoints}</div>
                  </div>
                  <div className="riot-metric">
                    <div className="k">승 / 패</div>
                    <div className="v">
                      {result.league.wins} / {result.league.losses}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="riot-card">
              <h3>최근 TFT 매치 {result.recentMatches.length}판 (최근 {result.matchCount}판 중)</h3>
              {result.recentMatches.length === 0 ? (
                <p className="riot-sub" style={{ margin: 0 }}>
                  최근 매치 상세를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
                </p>
              ) : (
                result.recentMatches.map((m) => {
                  const isTop = m.placement != null && m.placement <= 4;
                  return (
                    <div className="riot-match" key={m.matchId}>
                      <div className={`place ${isTop ? "top" : "bot"}`}>
                        {m.placement != null ? `${m.placement}등` : "-"}
                      </div>
                      <div className="desc">
                        <b>
                          Lv.{m.level ?? "-"} · {m.lastRound ?? "-"}라운드
                          {m.goldLeft != null ? ` · 남긴 골드 ${m.goldLeft}G` : ""}
                        </b>
                        <div>
                          {m.traits.length
                            ? m.traits.map((t) => `${t.name} ${t.units}`).join(" · ")
                            : "시너지 정보 없음"}
                        </div>
                        <div>
                          {m.units.length
                            ? `기물 ${m.units.length}명`
                            : "기물 정보 없음"}
                          {m.playedAt ? ` · ${formatPlayedAt(m.playedAt)}` : ""}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <p className="riot-hint">
              조회 시각 {formatPlayedAt(result.fetchedAt)} · 라이엇 개발 키는 24시간마다
              만료되니 developer.riotgames.com 에서 갱신한 뒤 Vercel 환경변수를 업데이트해
              주세요.
            </p>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">
          전적 연동은 이렇게 동작해요
          <span className="meta">서버 API 라우트</span>
        </h2>
        <div className="guide-list">
          <div className="guide-item">
            <div className="guide-top">
              <div className="guide-name">POST /api/riot/sync</div>
              <span className="mini-tag">account-v1</span>
            </div>
            <div className="guide-sub">
              Riot ID(닉네임#태그)를 리전 라우팅(asia 등)으로 계정 PUUID로 변환합니다.
            </div>
          </div>
          <div className="guide-item">
            <div className="guide-top">
              <div className="guide-name">tft-summoner-v1 · tft-league-v1</div>
              <span className="mini-tag">KR 플랫폼</span>
            </div>
            <div className="guide-sub">
              소환사 레벨과 랭크 티어·LP·승패를 조회합니다.
            </div>
          </div>
          <div className="guide-item">
            <div className="guide-top">
              <div className="guide-name">tft-match-v1</div>
              <span className="mini-tag">리전 서버</span>
            </div>
            <div className="guide-sub">
              최근 매치 ID와 상세 전적(등수·레벨·시너지)을 최대 4판까지 불러옵니다.
            </div>
          </div>
          <div className="guide-item">
            <div className="guide-top">
              <div className="guide-name">키가 없을 때</div>
              <span className="mini-tag">HTTP 503</span>
            </div>
            <div className="guide-sub">
              &ldquo;{RIOT_KEY_INACTIVE_MESSAGE}&rdquo; 안내를 돌려주고, 나머지 기능은 그대로
              동작합니다.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
