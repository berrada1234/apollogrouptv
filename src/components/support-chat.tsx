import { AssistantWidget } from "@/components/assistant-widget";
import { WhatsAppHelp } from "@/components/whatsapp-help";
import { assistantProvider } from "@/lib/assistant-providers";
import { getSettings } from "@/lib/settings";

/**
 * The floating chat: the 24/7 assistant once Cloudflare Workers AI (or an Anthropic key) is configured on the
 * server, otherwise WhatsApp help when a number is set. `lift` raises it above a mobile bottom tab bar.
 */
export async function SupportChat({ lift = false }: { lift?: boolean }) {
  const assistant = assistantProvider() !== null;
  const whatsapp = await getSettings().then((s) => s.general.whatsapp).catch(() => "");
  const widget = assistant ? <AssistantWidget whatsapp={whatsapp} /> : whatsapp ? <WhatsAppHelp whatsapp={whatsapp} /> : null;
  if (!widget || !lift) return widget;
  return <div className="contents [--chat-lift:4.5rem] lg:[--chat-lift:0px]">{widget}</div>;
}
