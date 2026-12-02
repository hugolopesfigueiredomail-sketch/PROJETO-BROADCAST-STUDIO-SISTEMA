import { useSyncExternalStore } from 'react';
import type { LinkState } from './types';

let state: LinkState = { online: false, lastPongAt: 0, lastHelloAt: 0, supported: true };
let lastMessageAt = 0;
let lastPongAt = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function getLink(): LinkState {
  return state;
}

export function getLastMessageAt(): number {
  return lastMessageAt;
}

export function subscribeLink(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useLink(): LinkState {
  return useSyncExternalStore(subscribeLink, getLink);
}

export function markMessage(): void {
  lastMessageAt = Date.now();
  if (!state.online) {
    state = { ...state, online: true };
    emit();
  }
}

export function markHello(): void {
  markMessage();
  state = { ...state, lastHelloAt: Date.now() };
  emit();
}

export function markPong(): void {
  lastPongAt = Date.now();
  markMessage();
  state = { ...state, lastPongAt };
  emit();
}

export function setOffline(): void {
  if (!state.online) return;
  state = { ...state, online: false };
  emit();
}

export function setSupported(supported: boolean): void {
  state = { ...state, supported };
  emit();
}
