chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === "START_SCRAPE") {
    scrapeSequentially().then(res => sendResponse(res));
    return true;
  }
});

async function scrapeSequentially() {

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // Remove emoji / icon characters but keep letters, numbers, punctuation and spaces
  const stripIcons = (s = "") => {
    try {
      return s.replace(/[^^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
    } catch (e) {
      // Fallback for environments without Unicode property escapes
      return s.replace(/[\u{1F300}-\u{1FAFF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}]/gu, '').trim();
    }
  };

  const sidebar =
    document.querySelector('div[role="feed"]') ||
    document.querySelector('.m67yec');

  if (!sidebar) {
    return { error: "Results sidebar not found" };
  }

  const processed = new Set();
  const collected = [];
  let noNewRounds = 0;

  while (noNewRounds < 10) {

    const cards = Array.from(sidebar.querySelectorAll('a.hfpxzc'));
    let foundNew = false;

    for (const card of cards) {

      const label = card.getAttribute("aria-label")?.trim();
      if (!label) continue;

      if (processed.has(label)) continue;

      foundNew = true;
      processed.add(label);

      // EXACT VIDEO TECHNIQUE
      card.scrollIntoView({ block: "start" });
      await sleep(700);
      card.click();

      // Wait for panel to change
      let loaded = false;
      for (let i = 0; i < 15; i++) {
        const panelName = document.querySelector('h1.DUwDvf')?.innerText || "";
        if (panelName && label.toLowerCase().includes(panelName.toLowerCase())) {
          loaded = true;
          break;
        }
        await sleep(300);
      }
      if (!loaded) continue;

      await sleep(600);

      const name =
        document.querySelector('h1.DUwDvf')?.innerText.trim().toUpperCase() || "";

      const rawAddress =
        document.querySelector('button[data-item-id="address"]')?.innerText.trim() || "";
      const address = stripIcons(rawAddress);

      if (!name || !address) continue;

      const uniqueKey = `${name}|${address}`;
      if (collected.some(x => `${x.name}|${x.address}` === uniqueKey)) continue;

      const rawPhone =
        document.querySelector('button[data-tooltip*="phone"]')?.innerText.trim() || "";
      const phone = stripIcons(rawPhone);

      const pin = address.match(/\d{6}/)?.[0] || "";

      collected.push({
        name,
        address,
        city: "",
        statePincode: `Tamil Nadu - ${pin}`,
        phone: phone ? `PH: ${phone}` : ""
      });

      // SMALL controlled scroll (critical)
      sidebar.scrollBy(0, 120);
      await sleep(700);
    }

    if (!foundNew) noNewRounds++;
    else noNewRounds = 0;

    sidebar.scrollBy(0, 300);
    await sleep(900);
  }

  return {
    title: (function(){
      const selectors = [
        '#searchboxinput',
        'input[aria-label="Search Google Maps"]',
        'input[aria-label="Search"]',
      ];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el && el.value && el.value.trim()) return el.value.trim();
      }
      return document.querySelector('h1')?.innerText || "Hospitals";
    })(),
    data: collected
  };
}
