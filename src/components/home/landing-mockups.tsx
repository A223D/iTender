// Decorative, non-interactive replicas of the product UI for the landing page.
// Styles live in landing-mockups.module.css (token colours, no blur).

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";

import s from "./landing-mockups.module.css";

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(" ");

const campaignImages = {
  "Spring Skincare Drop": "/campaign-spring-skincare.png",
  "Summer Pop-Up Tour": "/campaign-summer-pop-up-tour.png",
  "Studio Capsule": "/campaign-studio-capsule.png",
  "Founders Series": "/campaign-founders-series.png",
} as const;

/** Avatar size + initials font size. Sizing only; colours come from the CSS module. */
const avatarSize = (size: number, fontSize: number): CSSProperties => ({ width: size, height: size, fontSize });

function CampaignImage({ src, sizes = "180px" }: { src: string; sizes?: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className={s.cardImg} />;
}

export function WindowFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.window} aria-hidden="true">
      <div className={s.windowChrome}>
        <span className={s.windowDot} />
        <span className={s.windowDot} />
        <span className={s.windowDot} />
        <span className={s.windowTitle}>{title}</span>
      </div>
      <div>{children}</div>
    </div>
  );
}

export function MockupMatches() {
  return (
    <div className={cx(s.mk, s.matches)}>
      {/* Pane 1: campaigns */}
      <div>
        <div className={s.row} style={{ marginBottom: 6 }}>
          <span className={s.label}>Campaigns</span>
          <span className={cx(s.pill, s.pillUnread)}>7</span>
        </div>
        {[
          { i: "SS", label: "Spring Drop", active: true, badge: "4" },
          { i: "SP", label: "Summer Pop-Up", active: false },
          { i: "SC", label: "Studio Caps", active: false },
          { i: "FS", label: "Founders Ser.", active: false },
        ].map((row) => (
          <div key={row.i} className={cx(s.matchesRow, row.active && s.matchesRowActive)}>
            <span className={s.av} style={avatarSize(18, 8)}>{row.i}</span>
            <span className={cx(s.grow, s.truncate)}>{row.label}</span>
            {row.badge ? <span className={cx(s.pill, s.pillUnread, s.pillUnreadSm)}>{row.badge}</span> : null}
          </div>
        ))}
      </div>

      {/* Pane 2: threads */}
      <div>
        <span className={s.label}>Threads</span>
        {[
          { i: "JR", dot: true, active: false },
          { i: "MO", dot: true, active: true },
          { i: "PS", dot: false, active: false },
          { i: "SG", dot: false, active: false },
          { i: "RV", dot: false, active: false },
        ].map((row) => (
          <div key={row.i} className={cx(s.matchesRow, row.active && s.matchesRowActive)}>
            <span className={row.dot ? s.dot : s.dotSpacer} />
            <span className={s.av} style={avatarSize(24, 9)}>{row.i}</span>
            <div className={s.grow}>
              <div className={cx(s.bar, s.long)} />
              <div className={cx(s.bar, s.barThin, s.medium)} style={{ marginTop: 4 }} />
            </div>
          </div>
        ))}
      </div>

      {/* Pane 3: chat */}
      <div>
        <div className={s.chatHeader}>
          <span className={s.av} style={avatarSize(22, 9)}>MO</span>
          <div className={s.grow}>
            <p className={s.title}>Maya Okafor</p>
            <p className={s.meta}>@mayaplays · 18.4k</p>
          </div>
          <span className={cx(s.pill, s.pillCyan)}>MATCHED</span>
        </div>
        <div className={s.chatBody}>
          <div className={cx(s.bubble, s.bubbleThem)}>Could I shoot Friday morning instead? Light is better in my space.</div>
          <div className={cx(s.bubble, s.bubbleMe)}>Friday works — locking it.</div>
          <div className={cx(s.bubble, s.bubbleThem)}>Kit arrived this morning btw, packaging is gorgeous.</div>
          <div className={cx(s.bubble, s.bubbleMe)}>Glad you like it. Sending you the brief now.</div>
        </div>
        <div className={s.chatFooter}>
          <div className={s.composer}>
            <span className={s.meta}>Message Maya…</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MockupDashboard() {
  const cards = [
    { t: "Spring Skincare Drop", d: "9d", stack: 3, img: campaignImages["Spring Skincare Drop"] },
    { t: "Summer Pop-Up Tour", d: "22d", stack: 2, img: campaignImages["Summer Pop-Up Tour"] },
    { t: "Studio Capsule", d: "34d", stack: 0, img: campaignImages["Studio Capsule"] },
    { t: "Founders Series", d: "18d", stack: 2, img: campaignImages["Founders Series"] },
  ];
  return (
    <div className={cx(s.mk, s.cardGrid)}>
      {cards.map((c) => (
        <div key={c.t} className={s.card}>
          <div className={s.cardHero}>
            <CampaignImage src={c.img} />
            <span className={s.chip}>{c.d} left</span>
          </div>
          <div className={s.cardBody}>
            <p className={cx(s.title, s.truncate)} style={{ fontSize: 11 }}>{c.t}</p>
            <div className={cx(s.bar, s.long)} />
            <div className={cx(s.bar, s.medium)} />
            <div className={s.cardTags}>
              <span className={s.pill}>paid</span>
              <span className={s.pill}>UGC</span>
            </div>
          </div>
          <div className={s.cardFoot}>
            <span>{c.stack ? `${c.stack * 4} interested` : "no interest yet"}</span>
            <span className={s.stack}>
              {Array.from({ length: c.stack }).map((_, j) => <span key={j} className={s.stackAvatar} />)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MockupReview() {
  const applicants = [
    { i: "MO", n: "Maya Okafor", sel: false, check: true },
    { i: "JR", n: "Jordan Reyes", sel: true, check: false },
    { i: "PS", n: "Priya Shah", sel: false, check: true },
    { i: "SG", n: "Sam Greene", sel: false, check: false },
    { i: "RV", n: "Reese Vu", sel: false, check: true },
  ];
  return (
    <div className={cx(s.mk, s.review)}>
      <div>
        <div className={s.row} style={{ marginBottom: 4 }}>
          <span className={s.label}>Applicants</span>
          <span className={s.meta} style={{ marginLeft: "auto" }}>14</span>
        </div>
        {applicants.map((c) => (
          <div key={c.i} className={cx(s.reviewRow, c.sel && s.reviewRowActive)}>
            <span className={cx(s.check, c.check && s.checkOn)}>{c.check ? "✓" : ""}</span>
            <span className={s.av} style={avatarSize(20, 9)}>{c.i}</span>
            <div className={s.grow}>
              <p className={cx(s.title, s.truncate)} style={{ fontWeight: c.sel ? 600 : 500 }}>{c.n}</p>
              <div className={cx(s.bar, s.barThin, s.medium)} style={{ marginTop: 4 }} />
            </div>
          </div>
        ))}
      </div>

      <div>
        <div className={s.row} style={{ alignItems: "flex-start", gap: 10 }}>
          <span className={s.av} style={avatarSize(44, 13)}>JR</span>
          <div className={s.grow}>
            <p className={s.titleLg} style={{ fontSize: 13 }}>Jordan Reyes</p>
            <p className={s.meta} style={{ marginTop: 2 }}>@jordanr · Austin, TX</p>
            <div className={s.row} style={{ gap: 4, marginTop: 6 }}>
              <span className={cx(s.pill, s.pillCyan)}>lifestyle</span>
              <span className={cx(s.pill, s.pillCyan)}>wellness</span>
            </div>
          </div>
          <div className={s.row} style={{ gap: 4, flex: "none" }}>
            <div className={s.iconTile}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 2v11l-5 8a2 2 0 0 1-4-1v-6H3a2 2 0 0 1-2-2l2-8a2 2 0 0 1 2-2h12z" /></svg>
            </div>
            <div className={s.iconTileAccent}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 22V11l5-8a2 2 0 0 1 4 1v6h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7z" /></svg>
            </div>
          </div>
        </div>

        <div className={cx(s.panel, s.stats)}>
          {[
            { label: "IG", value: "24k", accent: false },
            { label: "TT", value: "8.1k", accent: false },
            { label: "ENG", value: "5.4%", accent: true },
          ].map((stat) => (
            <div key={stat.label}>
              <span className={s.statLabel}>{stat.label}</span>
              <span className={cx(s.statValue, stat.accent && s.accentText)}>{stat.value}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 10 }}>
          <p className={s.title} style={{ margin: "0 0 4px", fontSize: 9.5 }}>Pitch</p>
          <div className={cx(s.bar, s.long)} />
          <div className={cx(s.bar, s.long)} style={{ marginTop: 4 }} />
          <div className={cx(s.bar, s.medium)} style={{ marginTop: 4 }} />
        </div>

        <div className={s.thumbs}>
          <div className={s.placeholderImage}>IG · Mar</div>
          <div className={s.placeholderImage}>IG · Feb</div>
          <div className={s.placeholderImage}>TT · Feb</div>
        </div>
      </div>
    </div>
  );
}

function Phone({ children, flush }: { children: ReactNode; flush?: boolean }) {
  return (
    <div className={cx(s.mk, s.phone)} aria-hidden="true">
      <span className={s.notch} />
      <div className={cx(s.phoneInner, flush && s.phoneInnerFlush)}>{children}</div>
    </div>
  );
}

export function MockupPhoneDiscover() {
  return (
    <Phone>
      <div className={s.row} style={{ justifyContent: "space-between" }}>
        <span className={s.titleLg} style={{ fontStyle: "italic" }}>Discover</span>
        <span className={cx(s.pill, s.pillCyan)}>3 new</span>
      </div>
      <div className={s.card} style={{ marginTop: 2 }}>
        <div className={cx(s.cardHero, s.cardHeroTall)}>
          <CampaignImage src={campaignImages["Spring Skincare Drop"]} />
          <span className={s.chip}>9d left</span>
        </div>
        <div className={s.cardBody} style={{ padding: "10px 12px" }}>
          <p className={s.titleLg}>Spring Skincare Drop</p>
          <p className={s.meta}>$400 + product · NYC</p>
          <div className={s.row} style={{ gap: 4, marginTop: 2 }}>
            <span className={cx(s.pill, s.pillCyan)}>skincare</span>
            <span className={s.pill}>IG Reels</span>
          </div>
        </div>
      </div>
      <div className={s.ctaRow}>
        <span className={s.ctaAccent}>I&apos;m interested</span>
        <span className={s.ctaIcon}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </span>
      </div>
    </Phone>
  );
}

export function MockupPhoneChat() {
  return (
    <Phone flush>
      <div className={s.phoneChatHeader}>
        <span className={s.av} style={avatarSize(26, 9)}>L</span>
        <div className={s.grow}>
          <p className={s.title} style={{ fontSize: 11 }}>Lumen &amp; Co.</p>
          <p className={s.metaAccent}>Spring Skincare Drop</p>
        </div>
      </div>
      <div className={s.phoneChatBody}>
        <div className={cx(s.bubble, s.bubbleThem)}>Hi Maya! Loved your application — the morning routine angle is exactly it.</div>
        <div className={cx(s.bubble, s.bubbleMe)}>Thank you! Could I shoot Friday?</div>
        <div className={cx(s.bubble, s.bubbleThem)}>Friday&apos;s perfect. Kit&apos;s on the way</div>
        <div className={cx(s.bubble, s.bubbleMe)}>Amazing — can&apos;t wait.</div>
      </div>
      <div className={s.phoneChatFooter}>
        <div className={s.composer} style={{ height: 28 }}>
          <span className={s.meta}>Message…</span>
        </div>
      </div>
    </Phone>
  );
}

export function MockupPhoneProfile() {
  return (
    <Phone>
      <div className={s.profileHead}>
        <span className={s.av} style={avatarSize(48, 16)}>MO</span>
        <p className={s.titleLg}>@mayaplays</p>
        <p className={s.meta}>Lifestyle Creator · NYC</p>
      </div>
      <div className={cx(s.panel, s.stats2)}>
        <div>
          <span className={s.statLabel}>EARNED</span>
          <span className={cx(s.statValueLg, s.accentText)}>$1,840</span>
        </div>
        <div>
          <span className={s.statLabel}>DEALS</span>
          <span className={s.statValueLg}>7</span>
        </div>
      </div>
      <div className={s.column}>
        <span className={s.label}>Active</span>
        {["Spring Skincare Drop", "Summer Pop-Up Tour"].map((t) => (
          <div key={t} className={cx(s.card, s.cardRow)}>
            <span className={s.av} style={avatarSize(22, 9)}>{t[0]}</span>
            <div className={s.grow}>
              <p className={cx(s.title, s.truncate)} style={{ fontSize: 10 }}>{t}</p>
              <div className={cx(s.bar, s.barThin, s.medium)} style={{ marginTop: 3 }} />
            </div>
            <span className={cx(s.pill, s.pillCyan)}>live</span>
          </div>
        ))}
      </div>
    </Phone>
  );
}
