import { useEffect, useMemo, useRef, useState } from 'react';
import CityMap from './CityMap';
import {
  Bi, DECORATIONS, DISTRICTS, DistrictId, Lang, QUESTS, Quest, RANKS,
  STAGE_THRESHOLDS, STR, TOWN_HALL_STAGES,
} from './data';

const KEY = 'resbo-nagar-v1';

interface DiaryEntry { day: number; text: Bi }
interface GameState {
  lang: Lang; credits: number; coins: number;
  materials: Record<DistrictId, number>; details: Record<DistrictId, number>;
  completed: Record<string, number>; streak: number; lastDailyDate: string;
  dailyDoneDate: string; decorations: string[]; diary: DiaryEntry[];
  homeName: string; qualityGood: number; qualityTotal: number;
  favDistrict: DistrictId | ''; startedAt: string;
}
const fresh = (): GameState => ({
  lang: 'bn', credits: 0, coins: 0,
  materials: { school: 0, hospital: 0, market: 0, transport: 0 },
  details: { school: 0, hospital: 0, market: 0, transport: 0 },
  completed: {}, streak: 0, lastDailyDate: '', dailyDoneDate: '',
  decorations: [], diary: [], homeName: '', qualityGood: 0, qualityTotal: 0,
  favDistrict: '', startedAt: new Date().toISOString().slice(0, 10),
});
function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return fresh();
}
const todayStr = () => new Date().toISOString().slice(0, 10);
const dayDiff = (a: string, b: string) =>
  Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);
const stageOf = (mat: number) => STAGE_THRESHOLDS.filter((t) => mat >= t).length;
const rankOf = (credits: number) => [...RANKS].reverse().find((r) => !r.locked && credits >= r.credits) || RANKS[0];
const districtOf = (id: DistrictId) => DISTRICTS.find((d) => d.id === id)!;

type Screen = 'home' | 'board' | 'survey' | 'reward' | 'profile';
interface RewardInfo {
  quest: Quest; good: boolean; coins: number; materials: number; credit: number;
  stageBefore: number; stageAfter: number; rankBefore: string; rankAfter: string;
  isDaily: boolean; tooFast: boolean; attentionFailed: boolean;
}

export default function App() {
  const [g, setG] = useState<GameState>(load);
  const [screen, setScreen] = useState<Screen>('home');
  const [sheet, setSheet] = useState<DistrictId | 'town' | null>(null);
  const [quest, setQuest] = useState<Quest | null>(null);
  const [reward, setReward] = useState<RewardInfo | null>(null);
  const lang = g.lang;
  const t = (b: Bi) => b[lang];

  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* ignore */ }
    }, 200);
    return () => clearTimeout(id);
  }, [g]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const rank = rankOf(g.credits);
  const nextRank = RANKS.find((r) => r.credits > g.credits);
  const rankProgress = nextRank
    ? Math.min(100, (g.credits / nextRank.credits) * 100)
    : 100;
  const stages = useMemo(() => ({
    school: stageOf(g.materials.school), hospital: stageOf(g.materials.hospital),
    market: stageOf(g.materials.market), transport: stageOf(g.materials.transport),
  }), [g.materials]);
  const townStage = g.credits >= 21 ? 4 : g.credits >= 15 ? 3 : g.credits >= 3 ? 2 : g.credits >= 1 ? 1 : 0;

  const dailyQuest = useMemo(() => {
    const unlocked = QUESTS.filter((q) => g.credits >= q.lockCredits);
    const epochDays = Math.floor(Date.now() / 86400000);
    return unlocked[epochDays % unlocked.length];
  }, [g.credits]);
  const dailyUnlocked = g.credits >= 1;
  const dailyDone = g.dailyDoneDate === todayStr();

  const setLang = (l: Lang) => setG((s) => ({ ...s, lang: l }));
  const startQuest = (q: Quest) => { setQuest(q); setScreen('survey'); };

  function finishQuest(q: Quest, attentionPassed: boolean, avgMs: number) {
    const tooFast = avgMs < 2000;
    const good = attentionPassed && !tooFast;
    const n = q.questions.length;
    const first = !g.completed[q.id];
    const isDaily = dailyUnlocked && dailyQuest.id === q.id && !dailyDone;
    const favBonus = g.favDistrict === q.district && g.credits >= 6 ? 2 : 0;
    let coins = 0, materials = 0, credit = 0;
    if (!good) {
      coins = Math.floor((10 * n) / 2);
    } else if (isDaily) {
      coins = 10 * n + 20; materials = n + favBonus; credit = 1;
    } else if (first) {
      coins = 10 * n; materials = n + favBonus; credit = 1;
    } else {
      coins = Math.floor((10 * n) / 2); materials = Math.floor(n / 2) + favBonus;
    }
    const stageBefore = stageOf(g.materials[q.district]);
    const stageAfter = stageOf(g.materials[q.district] + materials);
    const rankBefore = rankOf(g.credits);
    const rankAfter = rankOf(g.credits + credit);
    const day = dayDiff(g.startedAt, todayStr()) + 1;
    const d = districtOf(q.district);

    setG((s) => {
      const diary = [...s.diary];
      if (good) {
        diary.unshift({ day, text: {
          bn: `“${q.title.bn}” কোয়েস্ট শেষ — +${coins} কয়েন, +${materials} ${d.name.bn} উপকরণ।`,
          en: `Finished “${q.title.en}” — +${coins} coins, +${materials} ${d.name.en} materials.` } });
        if (stageAfter > stageBefore) diary.unshift({ day, text: {
          bn: `${d.name.bn} এখন ${d.stages[stageAfter].bn} (ধাপ ${stageAfter})!`,
          en: `${d.name.en} is now ${d.stages[stageAfter].en} (Stage ${stageAfter})!` } });
        if (rankAfter.id !== rankBefore.id) diary.unshift({ day, text: {
          bn: `নতুন পদ: ${rankAfter.name.bn}!`, en: `New rank: ${rankAfter.name.en}!` } });
      }
      let streak = s.streak, lastDailyDate = s.lastDailyDate, dailyDoneDate = s.dailyDoneDate;
      if (good && isDaily) {
        const gap = lastDailyDate ? dayDiff(lastDailyDate, todayStr()) : 99;
        streak = gap <= 2 ? streak + 1 : 1; // one rest day does not break the streak
        lastDailyDate = todayStr(); dailyDoneDate = todayStr();
      }
      const decorations = [...s.decorations];
      if (rankAfter.id === 'mayor' && !decorations.includes('lights')) decorations.push('lights');
      return {
        ...s,
        coins: s.coins + coins,
        credits: s.credits + credit,
        materials: { ...s.materials, [q.district]: s.materials[q.district] + materials },
        details: good ? { ...s.details, [q.district]: s.details[q.district] + 1 } : s.details,
        completed: good ? { ...s.completed, [q.id]: (s.completed[q.id] || 0) + 1 } : s.completed,
        qualityTotal: s.qualityTotal + 1,
        qualityGood: s.qualityGood + (good ? 1 : 0),
        diary, streak, lastDailyDate, dailyDoneDate, decorations,
      };
    });
    setReward({ quest: q, good, coins, materials, credit, stageBefore, stageAfter,
      rankBefore: rankBefore.id, rankAfter: rankAfter.id, isDaily, tooFast, attentionFailed: !attentionPassed });
    setScreen('reward');
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={() => setScreen('home')}>
          <span className="brandIcon">🏙️</span>
          <div>
            <strong>{t(STR.appName)}</strong>
            <small>{t(STR.tagline)}</small>
          </div>
        </div>
        <div className="langToggle" role="group" aria-label={t(STR.language)}>
          <button className={lang === 'bn' ? 'on' : ''} onClick={() => setLang('bn')}>বাংলা</button>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
        </div>
      </header>

      <div className="statusBar">
        <span className="rankBadge">⭐ {t(rank.name)}</span>
        <span className="coinBadge">🪙 {g.coins}</span>
        <span className="streakBadge">🔥 {g.streak} {t(STR.streak)}</span>
      </div>
      <div className="rankProgressWrap">
        <div className="rankProgress" style={{ width: `${rankProgress}%` }} />
      </div>
      <p className="rankHint">
        {nextRank
          ? `${t(STR.nextRank)}: ${t(nextRank.name)} — ${nextRank.credits - g.credits} ${t(STR.creditsTo)}`
          : t(STR.topRank)}
      </p>

      {screen === 'home' && (
        <main>
          <p className="demoLabel">🧪 {t(STR.demoLabel)}</p>
          {g.credits === 0 && <p className="welcome">{t(STR.welcome)}</p>}
          <CityMap lang={lang} stages={stages} details={g.details} townStage={townStage}
            decorations={g.decorations} homeName={g.homeName} onTap={setSheet} />
          <div className="matChips">
            {DISTRICTS.map((d) => (
              <button key={d.id} className="matChip" style={{ borderColor: d.color }} onClick={() => setSheet(d.id)}>
                <span style={{ color: d.color }}>●</span> {t(d.name).replace(' এলাকা', '').replace(' District', '')}: {g.materials[d.id]} {t(STR.materials)}
              </button>
            ))}
          </div>
          <button className="bigBtn" onClick={() => setScreen('board')}>📋 {t(STR.questBoard)}</button>
          <section className="card dailyCard">
            <h3>🌅 {t(STR.dailyQuest)}</h3>
            {!dailyUnlocked && <p>🔒 {t(STR.dailyLocked)}</p>}
            {dailyUnlocked && dailyDone && <p>✅ {t(STR.dailyDone)}</p>}
            {dailyUnlocked && !dailyDone && (
              <>
                <p><strong>{t(dailyQuest.title)}</strong> · {t(STR.dailyBonus)}</p>
                <button className="btn" onClick={() => startQuest(dailyQuest)}>{t(STR.start)}</button>
              </>
            )}
          </section>
          <button className="btn ghost wide" onClick={() => setScreen('profile')}>👤 {t(STR.profile)}</button>
        </main>
      )}

      {screen === 'board' && (
        <main>
          <button className="btn ghost" onClick={() => setScreen('home')}>← {t(STR.city)}</button>
          <h2>📋 {t(STR.questBoard)}</h2>
          {DISTRICTS.map((d) => (
            <section key={d.id}>
              <h3 style={{ color: d.color }}>{t(d.name)} · {t(d.category)}</h3>
              {QUESTS.filter((q) => q.district === d.id).map((q) => {
                const locked = g.credits < q.lockCredits;
                const done = !!g.completed[q.id];
                const lockRank = RANKS.find((r) => r.credits === q.lockCredits);
                return (
                  <article key={q.id} className={`card questCard${locked ? ' locked' : ''}`} style={{ borderLeftColor: d.color }}>
                    <h4>{t(q.title)} {dailyUnlocked && dailyQuest.id === q.id && !dailyDone && <span className="dailyTag">🌅 {t(STR.dailyQuest)}</span>}</h4>
                    <p>{q.questions.length} {t(STR.questions)} · ~{q.minutes} {t(STR.minutes)}</p>
                    <p className="rewardPreview">{t(STR.reward)}: +{10 * q.questions.length} 🪙 · +{q.questions.length} {t(d.name)} {t(STR.materials)}</p>
                    {done && <p className="doneNote">✅ {t(STR.completedReplay)}</p>}
                    {locked
                      ? <p className="lockNote">🔒 {lockRank ? t(lockRank.name) : ''} {t(STR.lockedNeeds)} ({q.lockCredits} {t(STR.credits)})</p>
                      : <button className="btn" style={{ background: d.color }} onClick={() => startQuest(q)}>{t(STR.start)}</button>}
                  </article>
                );
              })}
            </section>
          ))}
        </main>
      )}

      {screen === 'survey' && quest && (
        <Survey quest={quest} lang={lang}
          onQuit={() => setScreen('board')}
          onFinish={(passed, avg) => finishQuest(quest, passed, avg)} />
      )}

      {screen === 'reward' && reward && (
        <Reward g={g} reward={reward} lang={lang} stages={stages} townStage={townStage}
          onCity={() => setScreen('home')} onMore={() => setScreen('board')}
          onRetry={() => startQuest(reward.quest)} />
      )}

      {screen === 'profile' && (
        <Profile g={g} lang={lang} setG={setG}
          onBack={() => setScreen('home')}
          onReset={() => { const l = g.lang; setG({ ...fresh(), lang: l }); setScreen('home'); }} />
      )}

      {sheet && (
        <div className="sheetOverlay" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            {sheet === 'town' ? (
              <>
                <h3>🏛️ {g.homeName || t(TOWN_HALL_STAGES[townStage])}</h3>
                <p>{t(STR.townHall)} · {t(STR.growsWithRank)}</p>
                <p>⭐ {t(rank.name)} — {g.credits} {t(STR.credits)}</p>
              </>
            ) : (() => {
              const d = districtOf(sheet);
              const mat = g.materials[sheet];
              const st = stages[sheet];
              return (
                <>
                  <h3 style={{ color: d.color }}>{t(d.name)}</h3>
                  <p>{t(d.category)} · {t(STR.stage)} {st}/5 — {t(d.stages[st])}</p>
                  <p>🧱 {mat} {t(STR.materials)}
                    {st < 5
                      ? ` · ${t(d.stages[st + 1])}: ${STAGE_THRESHOLDS[st] - mat} ${t(STR.needsMore)}`
                      : ` · ${t(STR.maxStage)}`}</p>
                  <button className="btn" style={{ background: d.color }}
                    onClick={() => { setSheet(null); setScreen('board'); }}>{t(STR.seeQuests)}</button>
                </>
              );
            })()}
            <button className="btn ghost" onClick={() => setSheet(null)}>{t(STR.close)}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Survey({ quest, lang, onQuit, onFinish }: {
  quest: Quest; lang: Lang; onQuit: () => void;
  onFinish: (attentionPassed: boolean, avgMs: number) => void;
}) {
  const t = (b: Bi) => b[lang];
  const d = districtOf(quest.district);
  const items = useMemo(() => {
    const qs = quest.questions.map((q) => ({ ...q, attention: false }));
    const at = Math.floor(qs.length / 2);
    const att = { q: STR.attentionQ, opts: STR.attentionOpts, attention: true, text: false };
    return [...qs.slice(0, at), att, ...qs.slice(at)];
  }, [quest]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [warn, setWarn] = useState(false);
  const durations = useRef<number[]>([]);
  const startedAt = useRef(Date.now());
  const attentionPassed = useRef(true);
  const item = items[idx];
  const realIdx = items.slice(0, idx + 1).filter((i) => !i.attention).length;

  useEffect(() => { startedAt.current = Date.now(); setSelected(null); setText(''); }, [idx]);

  function advance() {
    durations.current.push(Date.now() - startedAt.current);
    if (idx + 1 >= items.length) {
      const avg = durations.current.reduce((a, b) => a + b, 0) / durations.current.length;
      onFinish(attentionPassed.current, avg);
    } else setIdx(idx + 1);
  }
  function pick(i: number) {
    if (selected !== null) return;
    if (Date.now() - startedAt.current < 900) setWarn(true);
    setSelected(i);
    if (item.attention) attentionPassed.current = i === 2;
    setTimeout(advance, 380);
  }

  return (
    <main>
      <div className="rowGap">
        <button className="btn ghost" onClick={onQuit}>← {t(STR.quit)}</button>
        {idx > 0 && <button className="btn ghost" onClick={() => { durations.current.pop(); setIdx(idx - 1); }}>{t(STR.back)}</button>}
      </div>
      <h2 style={{ color: d.color }}>{t(quest.title)}</h2>
      <p className="qCount">
        {item.attention
          ? `👀 ${t(STR.watching)}`
          : `${t(STR.questionOf)} ${realIdx} ${t(STR.of)} ${quest.questions.length}`}
      </p>
      <div className="progressWrap">
        <div className="progress" style={{ width: `${(idx / items.length) * 100}%`, background: d.color }} />
      </div>
      {warn && <p className="warnNote">🐢 {t(STR.tooFastWarn)}</p>}
      <section className="card questionCard">
        <h3>{t(item.q)}</h3>
        {item.text ? (
          <>
            <input className="textInput" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={t(STR.typeAnswer)} maxLength={140} />
            <button className="btn wide" style={{ background: d.color }} disabled={text.trim().length < 2}
              onClick={advance}>{t(STR.next)} →</button>
          </>
        ) : (
          <div className="opts">
            {item.opts.map((opt, i) => (
              <button key={i} className={`optBtn${selected === i ? ' selected' : ''}`}
                style={selected === i ? { background: d.color, color: '#fff' } : { borderColor: d.color }}
                onClick={() => pick(i)}>{t(opt)}</button>
            ))}
          </div>
        )}
      </section>
      <p className="watchingHint">🏙️ {t(STR.watching)}</p>
    </main>
  );
}

function Reward({ g, reward, lang, stages, townStage, onCity, onMore, onRetry }: {
  g: GameState; reward: RewardInfo; lang: Lang;
  stages: Record<DistrictId, number>; townStage: number;
  onCity: () => void; onMore: () => void; onRetry: () => void;
}) {
  const t = (b: Bi) => b[lang];
  const d = districtOf(reward.quest.district);
  const [shownCoins, setShownCoins] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / 1100);
      setShownCoins(Math.round(reward.coins * p));
      if (p >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [reward.coins]);

  const nextRank = RANKS.find((r) => r.credits > g.credits);
  const mat = g.materials[reward.quest.district];
  const st = stages[reward.quest.district];

  return (
    <main className="rewardMain">
      {reward.good && <div className="sparkles" aria-hidden="true"><span>✨</span><span>⭐</span><span>🪙</span><span>✨</span><span>⭐</span></div>}
      <h2>{reward.good ? '🎉' : '💛'} {t(STR.questDone)}</h2>
      <p className="coinCount">🪙 +{shownCoins} {t(STR.coins)}</p>
      {reward.good ? (
        <>
          <p>🧱 +{reward.materials} {t(d.name)} {t(STR.materials)}
            {reward.isDaily && ' · 🌅 +20'}</p>
          {reward.stageAfter > reward.stageBefore
            ? <p className="growNote">🏗️ {t(d.name)} {t(STR.grewTo)} {t(d.stages[reward.stageAfter])} ({t(STR.stage)} {reward.stageAfter})!</p>
            : <p>{t(d.name)}: {t(d.stages[st])} ({t(STR.stage)} {st}/5)
                {st < 5 ? ` — ${STAGE_THRESHOLDS[st] - mat} ${t(STR.needsMore)}` : ` — ${t(STR.maxStage)}`}</p>}
          {reward.rankAfter !== reward.rankBefore &&
            <p className="growNote">⭐ {t(STR.newRank)} {t(RANKS.find((r) => r.id === reward.rankAfter)!.name)}</p>}
          <CityMap lang={lang} stages={stages} details={g.details} townStage={townStage}
            decorations={g.decorations} homeName={g.homeName} highlight={reward.quest.district} />
          <p>🔓 {t(STR.nextUnlock)}: {nextRank
            ? `${t(nextRank.name)} — ${nextRank.credits - g.credits} ${t(STR.creditsTo)}`
            : t(STR.topRank)}
            {st < 5 && ` · ${t(d.stages[st + 1])} — ${STAGE_THRESHOLDS[st] - mat} ${t(STR.materials)}`}</p>
          <p className="diaryNote">📖 {t(STR.diaryAdded)}</p>
        </>
      ) : (
        <>
          <p className="honestMsg">{t(STR.honestFail)}</p>
          <p>{t(STR.halfCoinsOnly)}</p>
          <button className="btn wide" style={{ background: d.color }} onClick={onRetry}>↻ {t(STR.tryAgain)}</button>
        </>
      )}
      {reward.good && <ShareButton lang={lang} />}
      <div className="rewardBtns">
        <button className="btn" onClick={onCity}>🏙️ {t(STR.backToCity)}</button>
        <button className="btn gold" onClick={onMore}>📋 {t(STR.oneMore)}</button>
      </div>
    </main>
  );
}

function ShareButton({ lang }: { lang: Lang }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const text = STR.shareText[lang];
    try {
      if (navigator.share) { await navigator.share({ title: 'Resbo Nagar', text, url: location.href }); return; }
      throw new Error('no share');
    } catch {
      try { await navigator.clipboard.writeText(`${text} ${location.href}`); setCopied(true); } catch { /* ignore */ }
    }
  }
  return <button className="btn ghost wide" onClick={share}>🔗 {copied ? STR.copied[lang] : STR.shareCity[lang]}</button>;
}

function Profile({ g, lang, setG, onBack, onReset }: {
  g: GameState; lang: Lang;
  setG: React.Dispatch<React.SetStateAction<GameState>>;
  onBack: () => void; onReset: () => void;
}) {
  const t = (b: Bi) => b[lang];
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameDraft, setNameDraft] = useState(g.homeName);
  const honest = g.qualityTotal ? Math.round((g.qualityGood / g.qualityTotal) * 100) : 100;
  const totalQuests = Object.values(g.completed).reduce((a, b) => a + b, 0);
  const current = rankOf(g.credits);

  return (
    <main>
      <button className="btn ghost" onClick={onBack}>← {t(STR.city)}</button>
      <h2>👤 {t(STR.profile)}</h2>
      <section className="card">
        <p className="bigStat">⭐ {t(current.name)} · 🪙 {g.coins} · 🔥 {g.streak}</p>
        <p>💛 {t(STR.honestScore)}: <strong>{honest}%</strong></p>
        <p className="smallNote">{t(STR.honestExplain)}</p>
        <p>📋 {t(STR.totalQuests)}: {totalQuests} · {g.credits} {t(STR.credits)}</p>
      </section>

      <h3>{t(STR.rankJourney)}</h3>
      <ol className="rankList">
        {RANKS.map((r) => (
          <li key={r.id} className={`${r.id === current.id ? 'current' : ''}${r.locked ? ' locked' : ''}${g.credits >= r.credits && !r.locked ? ' done' : ''}`}>
            <span>{r.locked ? '🔒' : g.credits >= r.credits ? '✅' : '⬜'} <strong>{t(r.name)}</strong></span>
            <small>{r.credits} {t(STR.credits)} · {r.locked ? t(STR.comingFull) : t(r.unlock)}</small>
          </li>
        ))}
      </ol>

      <h3>🏠 {t(STR.homeName)}</h3>
      {g.credits >= 1 ? (
        <div className="rowGap">
          <input className="textInput" value={nameDraft} maxLength={22}
            onChange={(e) => setNameDraft(e.target.value)} placeholder={t(STR.homeName)} />
          <button className="btn" onClick={() => setG((s) => ({ ...s, homeName: nameDraft.trim() }))}>{t(STR.save)}</button>
        </div>
      ) : <p className="smallNote">🔒 {t(STR.homeNameLocked)}</p>}

      <h3>❤️ {t(STR.favDistrict)}</h3>
      {g.credits >= 6 ? (
        <div className="matChips">
          {DISTRICTS.map((d) => (
            <button key={d.id} className={`matChip${g.favDistrict === d.id ? ' favOn' : ''}`}
              style={{ borderColor: d.color }}
              onClick={() => setG((s) => ({ ...s, favDistrict: d.id }))}>{t(d.name)}</button>
          ))}
        </div>
      ) : <p className="smallNote">🔒 {t(STR.favLocked)}</p>}

      <h3>🎀 {t(STR.shop)}</h3>
      {g.credits < 10
        ? <p className="smallNote">🔒 {t(STR.shopLocked)}</p>
        : DECORATIONS.map((dec) => {
            const owned = g.decorations.includes(dec.id);
            return (
              <div key={dec.id} className="card shopRow">
                <span>{dec.icon} {t(dec.name)} · 🪙 {dec.price}</span>
                {owned
                  ? <span>✅ {t(STR.owned)}</span>
                  : <button className="btn" disabled={g.coins < dec.price}
                      onClick={() => setG((s) => {
                        const day = dayDiff(s.startedAt, todayStr()) + 1;
                        return { ...s, coins: s.coins - dec.price,
                          decorations: [...s.decorations, dec.id],
                          diary: [{ day, text: { bn: `${dec.name.bn} কিনেছো।`, en: `Bought a ${dec.name.en}.` } }, ...s.diary] };
                      })}>
                      {g.coins < dec.price ? t(STR.notEnough) : t(STR.buy)}</button>}
              </div>
            );
          })}

      <h3>📖 {t(STR.diary)}</h3>
      {g.diary.length === 0
        ? <p className="smallNote">{t(STR.diaryEmpty)}</p>
        : <ul className="diaryList">
            {g.diary.map((e, i) => (
              <li key={i}><strong>{t(STR.day)} {e.day}:</strong> {t(e.text)}</li>
            ))}
          </ul>}

      <h3>⚙️ {t(STR.language)}</h3>
      <div className="langToggle big">
        <button className={lang === 'bn' ? 'on' : ''} onClick={() => setG((s) => ({ ...s, lang: 'bn' }))}>বাংলা</button>
        <button className={lang === 'en' ? 'on' : ''} onClick={() => setG((s) => ({ ...s, lang: 'en' }))}>English</button>
      </div>

      <div className="resetZone">
        {!confirmReset
          ? <button className="btn danger" onClick={() => setConfirmReset(true)}>🗑️ {t(STR.reset)}</button>
          : <>
              <p>{t(STR.resetConfirm)}</p>
              <div className="rowGap">
                <button className="btn danger" onClick={onReset}>{t(STR.yesReset)}</button>
                <button className="btn ghost" onClick={() => setConfirmReset(false)}>{t(STR.cancel)}</button>
              </div>
            </>}
      </div>
    </main>
  );
}
