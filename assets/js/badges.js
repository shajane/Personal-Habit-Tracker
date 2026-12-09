/* =========================================================
   Badges — per-habit medal case
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const { icon, ring, escapeHTML } = UI;

  UI.initChrome("badges");

  function nextTier(habit) {
    const best = HF.longestStreak(habit);
    return HF.badges(habit).find((tier) => best < tier.days) || null;
  }

  function renderSummary() {
    const { earned, total } = HF.allBadges();
    const pct = total ? Math.round((earned / total) * 100) : 0;

    $("#badge-total").textContent = `${earned} of ${total} earned`;
    $("#summary-bar").style.width = `${pct}%`;

    $("#summary-ring").innerHTML = ring(
      pct / 100,
      "var(--amber)",
      `<strong style="font-size:1.5rem;letter-spacing:-.04em">${earned}</strong><span style="font-size:.6rem;font-weight:600;color:var(--muted)">of ${total}</span>`,
      { size: 104, stroke: 8 }
    );

    /* find the closest unearned medal across all habits */
    let closest = null;
    HF.habits().forEach((habit) => {
      const best = HF.longestStreak(habit);
      const tier = nextTier(habit);
      if (!tier) return;
      const remaining = tier.days - best;
      if (!closest || remaining < closest.remaining) {
        closest = { habit, tier, remaining, best };
      }
    });

    if (!closest) {
      $("#summary-title").textContent = "Every medal earned";
      $("#summary-next").textContent = "Incredible. All six tiers are unlocked on every habit — keep the streaks alive.";
      return;
    }

    $("#summary-title").textContent = `${closest.remaining} ${closest.remaining === 1 ? "day" : "days"} to ${closest.tier.name}`;
    $("#summary-next").textContent = `${closest.habit.title} is at a ${closest.best}-day best streak. Hit ${closest.tier.days} in a row to unlock it.`;
  }

  function renderRows() {
    const wrap = $("#badge-rows");

    if (!HF.habits().length) {
      wrap.innerHTML = '<div class="empty"><strong>No habits yet</strong>Add a habit to start earning badges.</div>';
      return;
    }

    wrap.innerHTML = HF.habits()
      .map((habit) => {
        const tiers = HF.badges(habit);
        const earned = tiers.filter((tier) => tier.earned).length;
        const best = HF.longestStreak(habit);
        const next = tiers.find((tier) => !tier.earned);

        return `
          <section class="badge-row">
            <div class="badge-row-head">
              <div class="badge-title">
                <span class="dotmark" style="background:${habit.color}"></span>
                <h3>${escapeHTML(habit.title)}</h3>
                <span class="pill pill--muted">${escapeHTML(habit.category)}</span>
              </div>
              <span class="badge-count">${earned}/${tiers.length} earned · best ${best}d</span>
            </div>

            <div class="tiers">
              ${tiers
                .map(
                  (tier) => `
                  <div class="tier ${tier.earned ? "is-earned" : ""}" title="${tier.earned ? "Earned" : `Reach a ${tier.days}-day streak`}">
                    <div class="tier-medal">${icon(tier.earned ? "flame" : "lock", 20)}</div>
                    <strong>${tier.name}</strong>
                    <span>${tier.days}d</span>
                  </div>`
                )
                .join("")}
            </div>

            <div class="mini-legend" style="margin-top: 14px">
              <span>${next ? `Next: ${next.name} at ${next.days} days` : "All tiers unlocked"}</span>
              <span class="progress" style="width: 120px">
                <span style="width:${Math.round((best / (next ? next.days : tiers[tiers.length - 1].days)) * 100)}%; background: var(--amber)"></span>
              </span>
            </div>
          </section>`;
      })
      .join("");
  }

  function renderLegend() {
    $("#tier-legend").innerHTML = HF.BADGE_TIERS.map(
      (tier) => `
      <div class="tier is-earned">
        <div class="tier-medal">${icon("flame", 20)}</div>
        <strong>${tier.name}</strong>
        <span>${tier.days} day${tier.days === 1 ? "" : "s"}</span>
      </div>`
    ).join("");
  }

  renderSummary();
  renderRows();
  renderLegend();
})();
