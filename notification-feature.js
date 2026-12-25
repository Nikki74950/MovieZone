/* MovieZone browser notification test. Real push alerts need a push service and server subscription. */
(() => {
  const install = () => {
    const trigger = document.getElementById("notificationShortcut");
    if (!trigger || trigger.dataset.mzNotificationsReady) return;
    trigger.dataset.mzNotificationsReady = "true";
    trigger.addEventListener("click", async () => {
      if (!("Notification" in window)) {
        window.alert("This browser does not support notifications.");
        return;
      }
      if (Notification.permission === "denied") {
        window.alert("Notifications are blocked in your browser settings. You can enable them in site settings.");
        return;
      }
      if (Notification.permission === "default") {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          window.alert("Notification permission was not granted.");
          return;
        }
      }
      new Notification("MovieZone", {
        body: "Notifications are enabled on this device. New-release push alerts will be available when MovieZone connects a push-notification service.",
        icon: "favicon.svg"
      });
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
