// Probe only public metadata. Never display or run third-party script bodies.
const targets = [
  ["ScriptBlox fetch", "https://scriptblox.com/api/script/fetch?max=2&page=1"],
  ["ScriptBlox search", "https://scriptblox.com/api/script/search?q=admin&max=2&page=1"],
  ["ScriptBlox trending", "https://scriptblox.com/api/script/trending"],
  ["RobloxScripts index", "https://robloxscripts.com/api/v1"],
  ["RobloxScripts list", "https://robloxscripts.com/api/v1/scripts?limit=2"],
  ["RobloxScripts search", "https://robloxscripts.com/api/v1/scripts?q=blox%20fruits&limit=2"],
];
for (const [name, url] of targets) {
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 10000);
  try {
    const response = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
      redirect: "follow",
    });
    const type = response.headers.get("content-type") || "";
    const cors = response.headers.get("access-control-allow-origin");
    let info = {};
    if (type.includes("json")) {
      const data = await response.json();
      const list = data.result?.scripts ?? data.data;
      info = {
        responseKeys: Object.keys(data).slice(0, 8),
        scripts: Array.isArray(list) ? list.length : null,
        firstFields: Array.isArray(list) && list[0] ? Object.keys(list[0]).filter(key => key !== "script").slice(0, 18) : [],
        pagination: data.pagination ? Object.keys(data.pagination) : data.result?.totalPages ?? null,
        message: data.message || data.error || null,
      };
    } else {
      info = {htmlResponse: true, snippet: (await response.text()).slice(0, 70)};
    }
    console.log(JSON.stringify({name, status: response.status, type, cors, ...info}));
  } catch (error) {
    console.log(JSON.stringify({name, error: String(error)}));
  } finally {
    clearTimeout(timeout);
  }
}
