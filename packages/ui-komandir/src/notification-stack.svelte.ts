// Shared state of all open notifications. Each Notification registers here, so notifications of one group can show as one card stack.
type Entry = { id: number; group: string; close(): void };

const stackId = "ui-notification-stack";
let nextId = 0;
export const notificationState = $state<{ entries: Entry[]; expanded: Record<string, boolean>; confirming: Record<string, boolean> }>({ entries: [], expanded: {}, confirming: {} });

export function groupKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "default";
}

/** Returns the CSS selector of the group container and creates the stack and the group when they do not exist. A new group goes to the top. */
export function groupSelector(group: string): string {
  const id = `ui-notification-group-${group}`;
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.className = "ui-notification-stack";
    document.body.append(stack);
  }
  if (!document.getElementById(id)) {
    const element = document.createElement("section");
    element.id = id;
    element.className = "ui-notification-group";
    stack.prepend(element);
  }
  return `#${id}`;
}

export function registerNotification(group: string, close: () => void): number {
  const id = ++nextId;
  notificationState.entries.push({ id, group, close });
  return id;
}

export function unregisterNotification(id: number): void {
  const entry = notificationState.entries.find(item => item.id === id);
  notificationState.entries = notificationState.entries.filter(item => item.id !== id);
  if (!entry || notificationState.entries.some(item => item.group === entry.group)) return;
  delete notificationState.expanded[entry.group];
  delete notificationState.confirming[entry.group];
  // Keep the empty group until the closing animation of its last card ends.
  setTimeout(() => { if (!notificationState.entries.some(item => item.group === entry.group)) document.getElementById(`ui-notification-group-${entry.group}`)?.remove(); }, 400);
}

export function groupEntries(group: string): Entry[] {
  return notificationState.entries.filter(item => item.group === group);
}

export function closeGroup(group: string): void {
  notificationState.confirming[group] = false;
  for (const entry of groupEntries(group)) entry.close();
}
