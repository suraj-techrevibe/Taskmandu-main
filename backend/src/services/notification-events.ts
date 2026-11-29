import { dispatchNotification } from './notification-dispatch.service';
import { getUsersByRoles } from './recipient-resolver.service';

type EventType = 'attendance' | 'shift' | 'task' | 'hr' | 'leave';

export async function notifyRoles(options: {
  roles: string[];
  title: string;
  message: string;
  type: EventType;
  link?: string;
  excludeUserId?: string;
}): Promise<void> {
  const recipients = await getUsersByRoles(options.roles);
  await Promise.all(recipients
    .filter((recipient) => recipient.userId !== options.excludeUserId)
    .map((recipient) => dispatchNotification({
      title: options.title,
      message: options.message,
      type: options.type,
      recipientId: recipient.userId,
      link: options.link,
      sendEmail: false,
      emailData: { email: recipient.email, name: recipient.name },
    })));
}
