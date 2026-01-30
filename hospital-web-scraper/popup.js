document.getElementById('startBtn').addEventListener('click', async () => {
  const btn = document.getElementById('startBtn');
  const status = document.getElementById('status');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab.url.includes("google.com/maps")) {
    status.innerText = "Please open Google Maps!";
    return;
  }

  btn.disabled = true;
  status.innerText = "Scrolling sidebar & extracting details...";

  chrome.tabs.sendMessage(tab.id, { action: "START_SCRAPE" }, (response) => {
    if (chrome.runtime.lastError || !response || !response.data) {
      status.innerText = "Error encountered. Please refresh Maps.";
      btn.disabled = false;
      return;
    }

    status.innerText = `Found ${response.data.length} unique items. Generating file...`;
    generateDocx(response.data, response.title);
    
    status.innerText = "Done! Check your downloads.";
    btn.disabled = false;
  });
});