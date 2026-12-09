/* =========================================================
   Landing — hydrate static mockups with live-ish data
   ========================================================= */
(function () {
  "use strict";

  UI.hydrateIcons();

  /* hero stats */
  const habits = HF.habits();
  const best = HF.bestStreak();

  const habitsEl = document.getElementById("land-habits");
  const streakEl = document.getElementById("land-streak");
  if (habitsEl) habitsEl.textContent = habits.length;
  if (streakEl) streakEl.textContent = `${best} day${best === 1 ? "" : "s"}`;

  /* hero phone rings */
  const runHabit = habits.find((habit) => habit.type === "good") || habits[0];
  const quitHabit = habits.find((habit) => habit.type === "quit") || habits[1];

  const runRing = document.querySelector('[data-ring="run"]');
  if (runRing) {
    runRing.innerHTML = UI.ring(0, "#12b886", UI.icon("run", 12) + "<span>0/1</span>", { size: 46, stroke: 4 });
  }

  const quitRing = document.querySelector('[data-ring="quit"]');
  if (quitRing) {
    quitRing.innerHTML = UI.ring(0, "#f05a5a", UI.icon("phone-off", 12) + "<span>0/1</span>", { size: 46, stroke: 4 });
  }

  /* feature: insight heatmap */
  const heat = document.querySelector("[data-mock-heat]");
  if (heat && runHabit) {
    const { cells } = HF.contribution(runHabit, 13);
    heat.innerHTML = cells
      .map((cell) => {
        const level = cell.level >= 3 ? "c" : cell.level === 2 ? "b" : cell.level === 1 ? "a" : "";
        return `<i class="${level}"></i>`;
      })
      .join("");
  }

  /* feature: mini timer */
  const clock = document.querySelector("[data-mock-clock]");
  if (clock) {
    const circumference = 2 * Math.PI * 46;
    clock.innerHTML = `
      <svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)">
        <circle cx="50" cy="50" r="46" fill="none" stroke="#edf1f6" stroke-width="6"></circle>
        <circle cx="50" cy="50" r="46" fill="none" stroke="#0f9d74" stroke-width="6" stroke-linecap="round"
          stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${(circumference * 0.38).toFixed(2)}"></circle>
      </svg>
      <b>25:00</b>
      <span>/ 25:00</span>
    `;
  }
})();
