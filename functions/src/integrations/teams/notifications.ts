/**
 * US-076 -- Microsoft Teams Notification Integration
 */

interface TeamsMessage {
  title: string;
  text: string;
  sections?: Record<string, any>[];
}

export async function sendTeamsNotification(
  webhookUrl: string,
  message: TeamsMessage,
): Promise<boolean> {
  try {
    const card = {
      "@type": "MessageCard",
      "@context": "https://schema.org/extensions",
      summary: message.title,
      themeColor: "4F46E5",
      title: message.title,
      text: message.text,
      sections: message.sections ?? [],
    };

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    });

    return response.ok;
  } catch (err) {
    console.error("Teams notification failed:", err);
    return false;
  }
}

export function buildContractCard(
  title: string,
  status: string,
  url: string,
): Record<string, any>[] {
  return [
    {
      activityTitle: "Contract Update",
      facts: [
        { name: "Contract", value: title },
        { name: "Status", value: status },
      ],
      potentialAction: [
        {
          "@type": "OpenUri",
          name: "View Contract",
          targets: [{ os: "default", uri: url }],
        },
      ],
    },
  ];
}
