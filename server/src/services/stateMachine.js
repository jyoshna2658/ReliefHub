/**
 * Request Status State Machine
 * Valid transitions:
 * - REPORTED   -> [VERIFIED, REJECTED, MERGED]
 * - VERIFIED   -> [ASSIGNED, REJECTED, MERGED]
 * - ASSIGNED   -> [IN_PROGRESS, VERIFIED, REJECTED]
 * - IN_PROGRESS-> [RESOLVED, ASSIGNED]
 * - RESOLVED   -> [] (terminal)
 * - REJECTED   -> [] (terminal)
 * - MERGED     -> [] (terminal)
 */

const ALLOWED_TRANSITIONS = {
  REPORTED: ['VERIFIED', 'REJECTED', 'MERGED'],
  VERIFIED: ['ASSIGNED', 'REJECTED', 'MERGED'],
  ASSIGNED: ['IN_PROGRESS', 'VERIFIED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'ASSIGNED'],
  RESOLVED: ['VERIFIED'], // Allow emergency reopen if required by coordinator
  REJECTED: [],
  MERGED: []
};

/**
 * Validate status transition
 * @param {string} currentStatus
 * @param {string} nextStatus
 * @returns {{ valid: boolean, error?: string }}
 */
function validateStatusTransition(currentStatus, nextStatus) {
  const current = String(currentStatus).toUpperCase();
  const next = String(nextStatus).toUpperCase();

  if (current === next) {
    return { valid: true };
  }

  const allowed = ALLOWED_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    return {
      valid: false,
      error: `Invalid status transition from "${current}" to "${next}". Allowed transitions: ${allowed.length ? allowed.join(', ') : 'None (Terminal state)'}`
    };
  }

  return { valid: true };
}

module.exports = {
  ALLOWED_TRANSITIONS,
  validateStatusTransition
};
