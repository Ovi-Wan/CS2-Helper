// Registers the offline worker. Trusted Types is on, so its address has to be approved here,
// and this policy approves exactly one address.
export function startOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const policy = window.trustedTypes?.createPolicy("cs2-helper", {
    createScriptURL: (url) => {
      if (url !== "/sw.js") throw new TypeError("Blocked script address");
      return url;
    },
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(policy ? policy.createScriptURL("/sw.js") : "/sw.js").catch(() => {});
  });
}
