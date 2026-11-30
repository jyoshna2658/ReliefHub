/**
 * Generate human-friendly disaster tracking IDs (e.g. CHN-7K3Q)
 */
function generateTrackingId(prefix = 'CHN') {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // exclude confusing chars 0, 1, I, O
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
}

module.exports = {
  generateTrackingId
};
