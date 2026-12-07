import definitions from './topics.json';
export const topics = definitions;
export const topicName = (id: string) =>
  topics.find((t) => t.id === id)?.name ?? id;
