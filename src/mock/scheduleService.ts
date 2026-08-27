import type { ScheduleMockData } from '../types/domain';
import rawData from '../data/schedule-mock-data.json';

const ARTIFICIAL_DELAY_MS = 450;

export function fetchScheduleData(): Promise<ScheduleMockData> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(rawData as ScheduleMockData);
    }, ARTIFICIAL_DELAY_MS);
  });
}
