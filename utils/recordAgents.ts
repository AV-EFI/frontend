type Activity = {
  category?: string;
  type?: string;
  has_agent?: Array<{ has_name?: string } | null> | null;
};

type EventWithActivities = { has_activity?: Array<Activity | null> | null } | null;

export const DIRECTOR_TYPES = ['Director', 'Creator'];

/** Names of the agents of one activity category across all events, optionally limited to some activity types. */
export function agentNames(events: unknown, category: string, types?: string[]): string[] {
  if (!Array.isArray(events)) return [];

  return (events as EventWithActivities[])
    .flatMap(event => (Array.isArray(event?.has_activity) ? event.has_activity : []))
    .filter(activity => activity?.category === category && (!types || types.includes(activity.type ?? '')))
    .flatMap(activity => (Array.isArray(activity?.has_agent) ? activity.has_agent : []))
    .map(agent => agent?.has_name ?? '')
    .filter(Boolean);
}
