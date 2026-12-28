import type { Notification } from './notification.schema';

interface Message {
  subject: string;
  text: string;
}

/** Plain text only, so a tool name can never inject markup into an email. */
export function renderMessage(notification: Notification): Message {
  if (notification.template === 'loan.overdue') {
    const { toolName, endDate, daysOverdue } = notification;
    const days = daysOverdue === 1 ? '1 day' : `${daysOverdue} days`;
    return {
      subject: `Reminder: please return ${toolName}`,
      text: `${toolName} was due back on ${endDate}, ${days} ago. Please return it to your neighbor.`,
    };
  }

  const { template, toolName, startDate, endDate } = notification;
  const dates =
    startDate === endDate
      ? `on ${startDate}`
      : `from ${startDate} to ${endDate}`;

  switch (template) {
    case 'loan.created':
      return {
        subject: `New request: ${toolName}`,
        text: `A neighbor would like to borrow your ${toolName} ${dates}. Open LendLoop to approve or decline.`,
      };
    case 'loan.approved':
      return {
        subject: `Approved: ${toolName}`,
        text: `Your request for ${toolName} ${dates} was approved.`,
      };
    case 'loan.declined':
      return {
        subject: `Declined: ${toolName}`,
        text: `Your request for ${toolName} ${dates} was declined.`,
      };
    case 'loan.cancelled':
      return {
        subject: `Cancelled: ${toolName}`,
        text: `The request for your ${toolName} ${dates} was cancelled.`,
      };
    case 'loan.returned':
      return {
        subject: `Returned: ${toolName}`,
        text: `The lender marked ${toolName} as returned. Thank you!`,
      };
  }
}
