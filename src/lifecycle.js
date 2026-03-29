import { STATUS_ORDER, STATUS_TRANSITIONS } from './constants.js';

export function isValidStatus(status) {
  return STATUS_ORDER.includes(status);
}

export function canTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) {
    return true;
  }

  if (!isValidStatus(fromStatus) || !isValidStatus(toStatus)) {
    return false;
  }

  return STATUS_TRANSITIONS[fromStatus].includes(toStatus);
}

export function assertValidTransition(fromStatus, toStatus) {
  if (!canTransition(fromStatus, toStatus)) {
    throw new Error(
      `Invalid status transition: ${fromStatus} -> ${toStatus}. Allowed: ${fromStatus} -> ${STATUS_TRANSITIONS[fromStatus].join(', ') || '(none)'}`
    );
  }
}
