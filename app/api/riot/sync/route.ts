import { NextResponse } from "next/server";
import { RIOT_KEY_INACTIVE_MESSAGE } from "@/lib/site";

/**
 * Riot 전적 연동 API — 서버 전용
 *
 * POST /api/riot/sync  { riotId: "닉네임#태그", region?: "kr" }
 *   → account-v1 → tft-summoner-v1 → tft-league-v1 → tft-match-v1 순서로 조회해 요약 반환
 * GET  /api/riot/sync
 *   → 서버에 RIOT_API_KEY 가 설정되어 있는지만 알려 줌 (키 값 자체는 절대 반환하지 않음)
 *
 * RIOT_API_KEY 는 process.env 에서만 읽으며 브라우저(클라이언트 번들)로 전달되지 않습니다.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/** 플랫폼(지역) 서버 → 리전 라우팅 (account-v1 / tft-match-v1) */
const RIOT_ROUTING: Record<string, string> = {
  kr: "asia",
  jp1: "asia",
  na1: "americas",
  br1: "americas",
  la1: "americas",
  la2: "americas",
  euw1: "europe",
  eun1: "europe",
  tr1: "europe",
  ru: "europe",
  oc1: "sea",
  sg2: "sea",
  tw2: "sea",
  vn2: "sea",
};

const SUPPORTED_REGIONS = ["kr", "jp1", "na1", "euw1", "sg2"] as const;

type RiotAccount = {
  puuid: string;
  gameName: string;
  tagLine: string;
};

type RiotSummoner = {
  puuid?: string;
  profileIconId?: number;
  summonerLevel?: number;
  revisionDate?: number;
};

type RiotLeagueEntry = {
  queueType?: string;
  tier?: string;
  rank?: string;
  leaguePoints?: number;
  wins?: number;
  losses?: number;
};

type RiotMatchParticipant = {
  puuid?: string;
  placement?: number;
  level?: number;
  gold_left?: number;
  last_round?: number;
  traits?: { name?: string; num_units?: number; style?: number }[];
  units?: { character_id?: string; tier?: number }[];
};

type RiotMatch = {
  metadata?: { match_id?: string };
  info?: {
    game_datetime?: number;
    queue_id?: number;
    tft_set_number?: number;
    participants?: RiotMatchParticipant[];
  };
};

class RiotRequestError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "RiotRequestError";
    this.status = status;
    this.code = code;
  }
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

function getApiKey(): string {
  return (process.env.RIOT_API_KEY || "").trim();
}

async function riotFetchJson<T>(url: string, apiKey: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        "X-Riot-Token": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
  } catch {
    throw new RiotRequestError(
      504,
      "RIOT_TIMEOUT",
      "라이엇 API 응답이 지연되고 있어요. 잠시 뒤 다시 시도해 주세요."
    );
  }

  if (res.ok) {
    try {
      return (await res.json()) as T;
    } catch {
      throw new RiotRequestError(502, "RIOT_BAD_RESPONSE", "라이엇 API 응답을 읽지 못했어요.");
    }
  }

  if (res.status === 401 || res.status === 403) {
    throw new RiotRequestError(
      401,
      "RIOT_KEY_INVALID",
      "라이엇 API 키가 만료되었거나 올바르지 않아요. developer.riotgames.com 에서 새 키를 발급받아 Vercel 환경변수 RIOT_API_KEY 를 갱신해 주세요."
    );
  }
  if (res.status === 404) {
    throw new RiotRequestError(
      404,
      "RIOT_ID_NOT_FOUND",
      "Riot ID(닉네임#태그)를 찾지 못했어요. 오타와 서버를 확인해 주세요."
    );
  }
  if (res.status === 429) {
    throw new RiotRequestError(
      429,
      "RIOT_RATE_LIMITED",
      "라이엇 API 호출 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요."
    );
  }
  if (res.status === 400) {
    throw new RiotRequestError(
      400,
      "RIOT_BAD_REQUEST",
      "Riot ID 형식이 올바르지 않아요. (예: Hide on bush#KR1)"
    );
  }
  throw new RiotRequestError(502, "RIOT_UPSTREAM_ERROR", `라이엇 API 오류 (${res.status})`);
}

/** Riot 내부 이름에서 세트 접두어를 떼어 사람이 읽기 쉬운 이름으로 */
function cleanRiotName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/^(tft\d*_|set\d+_)+/i, "")
    .replace(/_/g, " ")
    .trim();
}

function titleCase(value: unknown): string {
  const s = typeof value === "string" ? value.toLowerCase() : "";
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function summarizeMatch(matchId: string, raw: RiotMatch, puuid: string) {
  const info = raw?.info;
  const me = info?.participants?.find((p) => p.puuid === puuid);
  if (!me) return null;

  const traits = (me.traits || [])
    .filter((t) => typeof t.style === "number" && t.style > 0 && t.name)
    .sort((a, b) => (b.style || 0) - (a.style || 0) || (b.num_units || 0) - (a.num_units || 0))
    .slice(0, 4)
    .map((t) => ({
      name: cleanRiotName(t.name),
      units: t.num_units || 0,
      tier: t.style || 0,
    }));

  return {
    matchId,
    placement: typeof me.placement === "number" ? me.placement : null,
    level: typeof me.level === "number" ? me.level : null,
    goldLeft: typeof me.gold_left === "number" ? me.gold_left : null,
    lastRound: typeof me.last_round === "number" ? me.last_round : null,
    queueId: typeof info?.queue_id === "number" ? info.queue_id : null,
    playedAt:
      typeof info?.game_datetime === "number"
        ? new Date(info.game_datetime).toISOString()
        : null,
    traits,
    units: (me.units || [])
      .slice(0, 12)
      .map((u) => ({ name: cleanRiotName(u.character_id), stars: u.tier || 1 })),
  };
}

/** 서버에 키가 설정되어 있는지만 상태 조회 */
export async function GET() {
  const configured = Boolean(getApiKey());
  return json({
    ok: true,
    configured,
    service: "riot-tft-sync",
    message: configured
      ? "서버에 RIOT_API_KEY 가 설정되어 있어요. Riot ID를 입력하면 TFT 전적을 불러옵니다."
      : RIOT_KEY_INACTIVE_MESSAGE,
  });
}

/** Riot ID로 계정·소환사·티어·최근 TFT 매치를 조회 */
export async function POST(request: Request) {
  const apiKey = getApiKey();

  // 1) 키가 없으면 503 + 설정 안내
  if (!apiKey) {
    return json(
      {
        ok: false,
        configured: false,
        code: "RIOT_API_KEY_MISSING",
        error: RIOT_KEY_INACTIVE_MESSAGE,
        hint: "Vercel 프로젝트 → Settings → Environment Variables → RIOT_API_KEY 를 추가한 뒤 Redeploy 해 주세요. 로컬에서는 .env.local 에 설정하면 됩니다.",
      },
      503
    );
  }

  // 2) 요청 본문 검증
  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
  } catch {
    body = {};
  }

  const riotId = typeof body.riotId === "string" ? body.riotId.trim() : "";
  const region = (typeof body.region === "string" ? body.region : "kr").trim().toLowerCase();

  if (!riotId || !riotId.includes("#")) {
    return json(
      {
        ok: false,
        error: "Riot ID를 '닉네임#태그' 형식으로 입력해 주세요. (예: Hide on bush#KR1)",
      },
      400
    );
  }

  const hashIndex = riotId.lastIndexOf("#");
  const gameName = riotId.slice(0, hashIndex).trim();
  const tagLine = riotId.slice(hashIndex + 1).trim();
  if (!gameName || !tagLine || gameName.length > 32 || tagLine.length > 10) {
    return json(
      {
        ok: false,
        error: "Riot ID를 '닉네임#태그' 형식으로 다시 확인해 주세요. (예: Hide on bush#KR1)",
      },
      400
    );
  }

  const routing = RIOT_ROUTING[region];
  if (!routing) {
    return json(
      {
        ok: false,
        error: `지원하지 않는 서버예요. 지원 서버: ${SUPPORTED_REGIONS.join(", ")}`,
      },
      400
    );
  }

  try {
    // 3) account-v1 — Riot ID → PUUID (리전 라우팅: asia 등)
    const account = await riotFetchJson<RiotAccount>(
      `https://${routing}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
      apiKey
    );
    if (!account?.puuid) {
      throw new RiotRequestError(404, "RIOT_ID_NOT_FOUND", "Riot ID를 찾지 못했어요. 오타와 서버를 확인해 주세요.");
    }

    const puuid = account.puuid;

    // 4) tft-summoner-v1 · tft-league-v1 (플랫폼 서버) · tft-match-v1 ids (리전 서버) 병렬 조회
    const [summonerRes, leagueRes, matchIdsRes] = await Promise.allSettled([
      riotFetchJson<RiotSummoner>(
        `https://${region}.api.riotgames.com/tft/summoner/v1/summoners/by-puuid/${encodeURIComponent(puuid)}`,
        apiKey
      ),
      riotFetchJson<RiotLeagueEntry[]>(
        `https://${region}.api.riotgames.com/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`,
        apiKey
      ),
      riotFetchJson<string[]>(
        `https://${routing}.api.riotgames.com/tft/match/v1/matches/by-puuid/${encodeURIComponent(puuid)}/ids?start=0&count=8`,
        apiKey
      ),
    ]);

    // 인증/한도 오류는 즉시 위로 전달, 소환사·리그 정보 없음은 완화 처리
    for (const result of [summonerRes, leagueRes]) {
      if (
        result.status === "rejected" &&
        result.reason instanceof RiotRequestError &&
        (result.reason.status === 401 || result.reason.status === 429)
      ) {
        throw result.reason;
      }
    }
    if (matchIdsRes.status === "rejected") {
      throw matchIdsRes.reason;
    }

    const summoner = summonerRes.status === "fulfilled" ? summonerRes.value : null;
    const leagueEntries = leagueRes.status === "fulfilled" ? leagueRes.value : null;
    const matchIds = Array.isArray(matchIdsRes.value) ? matchIdsRes.value : [];

    const ranked =
      leagueEntries && Array.isArray(leagueEntries)
        ? leagueEntries.find((e) => e.queueType === "RANKED_TFT") || null
        : null;

    const tierText = ranked
      ? `${titleCase(ranked.tier)} ${ranked.rank || ""} · ${ranked.leaguePoints ?? 0}LP (${ranked.wins ?? 0}승 ${ranked.losses ?? 0}패)`.replace(/\s+/g, " ").trim()
      : "언랭크";

    // 5) tft-match-v1 — 최근 매치 최대 4판 상세 조회 (실패한 판은 건너뜀)
    const recentIds = matchIds.slice(0, 4);
    const detailResults = await Promise.allSettled(
      recentIds.map((id) =>
        riotFetchJson<RiotMatch>(
          `https://${routing}.api.riotgames.com/tft/match/v1/matches/${encodeURIComponent(id)}`,
          apiKey
        )
      )
    );

    const recentMatches = detailResults
      .map((result, idx) => {
        if (result.status !== "fulfilled") return null;
        return summarizeMatch(recentIds[idx], result.value, puuid);
      })
      .filter((m): m is NonNullable<typeof m> => Boolean(m));

    return json({
      ok: true,
      configured: true,
      fetchedAt: new Date().toISOString(),
      region,
      account: {
        gameName: account.gameName || gameName,
        tagLine: account.tagLine || tagLine,
      },
      summoner: summoner
        ? {
            level: typeof summoner.summonerLevel === "number" ? summoner.summonerLevel : null,
            profileIconId:
              typeof summoner.profileIconId === "number" ? summoner.profileIconId : null,
          }
        : null,
      tierText,
      league: ranked
        ? {
            tier: titleCase(ranked.tier),
            rank: ranked.rank || "",
            leaguePoints: ranked.leaguePoints ?? 0,
            wins: ranked.wins ?? 0,
            losses: ranked.losses ?? 0,
          }
        : null,
      matchCount: matchIds.length,
      matchIds,
      recentMatches,
    });
  } catch (error) {
    if (error instanceof RiotRequestError) {
      // 서버 키 문제(401)는 클라이언트 잘못이 아니므로 502로 반환
      const status = error.status === 401 ? 502 : error.status;
      return json({ ok: false, code: error.code, error: error.message }, status);
    }
    return json(
      {
        ok: false,
        code: "RIOT_SYNC_FAILED",
        error: "라이엇 API 연결 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.",
      },
      502
    );
  }
}
