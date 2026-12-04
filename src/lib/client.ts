import { apiClient } from './api';
import { mockClient } from './mock';
import type { DataClient } from './client-types';

export const isMock = process.env.NEXT_PUBLIC_DEMO_MODE === 'mock';
export const client: DataClient = isMock ? mockClient : apiClient;
