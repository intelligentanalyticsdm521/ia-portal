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
