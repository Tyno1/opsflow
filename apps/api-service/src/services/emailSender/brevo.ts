import { BrevoClient } from "@getbrevo/brevo";
import { requireEnv } from "@/utils/requireEnv.js";

export type EmailMessage = {
	to: { email: string; name?: string };
	subject: string;
	html: string;
	text: string;
};

const brevoClient = new BrevoClient({
	apiKey: process.env.BREVO_EMAIL_API_KEY,
});

export async function sendEmail(
	message: EmailMessage,
): Promise<{ messageId: string | null }> {
	const response = await brevoClient.transactionalEmails.sendTransacEmail({
		sender: {
			email: requireEnv("EMAIL_SENDER_ADDRESS"),
			name: process.env.EMAIL_SENDER_NAME ?? "Opsflow",
		},
		to: [message.to],
		subject: message.subject,
		htmlContent: message.html,
		textContent: message.text,
	});
	return { messageId: response.messageId ?? null };
}
