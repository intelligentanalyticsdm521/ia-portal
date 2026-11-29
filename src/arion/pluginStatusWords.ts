// 29 Nov 2026 (D-PBP-S5-MEDIA-WEBSITE, new item): Website > Media showed the raw status "not_installed" in its yellow
// banner. Plain words instead, in the pattern the page's other states use: what it means, then what to do. PURE.
export function pluginStatusWords(status: string | null | undefined): string {
  switch (status) {
    case "not_installed":
      return "The plugin that connects your website to IDA is not installed yet, so IDA cannot read your pictures. It is part of what we look after: tell us and we will install it for you.";
    case "disconnected":
      return "The plugin on your website is not connected to IDA. Tell us and we will reconnect it for you.";
    case "token_invalid":
      return "The link between IDA and your website has expired. Tell us and we will reconnect it for you.";
    case "unreachable":
    case "timeout":
      return "IDA could not reach your website just now. Try again in a few minutes. If it stays this way, tell us and we will look at it.";
    default:
      return "IDA could not read your website just now. Try again in a few minutes. If it stays this way, tell us and we will look at it.";
  }
}

// 29 Nov 2026 (second pass): every other place that printed a raw status code to the owner uses these. PURE.
function humanize(code: string): string {
  const t = code.replace(/[_-]+/g, " ").trim().toLowerCase();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

/** Website hosting status ("Site status" row). */
export function siteStatusLabel(status: string | null | undefined): string {
  switch ((status || "").toLowerCase()) {
    case "":
      return "Not checked yet";
    case "active":
    case "live":
    case "online":
    case "up":
    case "ok":
    case "healthy":
      return "Online";
    case "down":
    case "offline":
    case "unreachable":
    case "timeout":
      return "Not reachable just now";
    case "suspended":
      return "Paused";
    case "provisioning":
    case "pending":
    case "building":
      return "Being set up";
    default:
      return humanize(status as string);
  }
}

/** Website security certificate (SSL) status. */
export function sslStatusLabel(status: string | null | undefined): string {
  switch ((status || "").toLowerCase()) {
    case "":
      return "Not checked yet";
    case "valid":
    case "active":
    case "ok":
    case "secure":
      return "Secure";
    case "expiring":
    case "expiring_soon":
      return "Renews soon";
    case "expired":
      return "Expired";
    case "missing":
    case "none":
    case "invalid":
    case "error":
      return "Not secure yet";
    default:
      return humanize(status as string);
  }
}

/** One row of the website update history. */
export function updateLogStatusLabel(status: string | null | undefined): string {
  switch ((status || "").toLowerCase()) {
    case "success":
      return "Done";
    case "failure":
    case "failed":
    case "error":
      return "Did not work";
    case "pending":
    case "queued":
    case "running":
      return "In progress";
    case "skipped":
      return "Skipped";
    case "rolled_back":
    case "rollback":
      return "Put back";
    default:
      return humanize(status || "");
  }
}
