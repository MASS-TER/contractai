/**
 * US-076 -- Slack Notification Integration
 */

interface SlackMessage {
  channel?: string;
  text: string;
  blocks?: Record<string, any>[];
}

export async function sendSlackNotification(
  webhookUrl: string,
  message: SlackMessage,
): Promise<boolean> {
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: message.text,
        blocks: message.blocks ?? [
          {
            type: "section",
            text: { type: "mrkdwn", text: message.text },
          },
        ],
      }),
    });

    return response.ok;
  } catch (err) {
    console.error("Slack notification failed:", err);
    return false;
  }
}

export function buildContractBlock(
  title: string,
  status: string,
  url: string,
): Record<string, any>[] {
  return [
    {
      type: "header",
      text: { type: "plain_text", text: "Contract Update" },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Contract:*\n${title}` },
        { type: "mrkdwn", text: `*Status:*\n${status}` },
      ],
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "View Contract" },
          url,
        },
      ],
    },
  ];
}
