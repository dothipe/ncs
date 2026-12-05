// Helper function to convert Facebook short share/video links to standard formats
export const cleanFacebookUrlForEmbed = (url: string): string => {
  if (!url) return "";
  let clean = url.trim();

  // Pattern 1: facebook.com/share/v/ID or facebook.com/share/r/ID
  const shareVRRegex = /facebook\.com\/share\/[vr]\/([^/?#\s]+)/i;
  const matchVR = clean.match(shareVRRegex);
  if (matchVR && matchVR[1]) {
    return `https://www.facebook.com/watch/?v=${matchVR[1]}`;
  }

  // Pattern 2: facebook.com/share/ID (without v or r)
  const shareRegex = /facebook\.com\/share\/([^/?#\s]+)/i;
  const matchShare = clean.match(shareRegex);
  if (matchShare && matchShare[1]) {
    return `https://www.facebook.com/watch/?v=${matchShare[1]}`;
  }

  // Pattern 3: fb.watch/ID
  const fbWatchRegex = /fb\.watch\/([^/?#\s]+)/i;
  const matchFbWatch = clean.match(fbWatchRegex);
  if (matchFbWatch && matchFbWatch[1]) {
    return `https://www.facebook.com/watch/?v=${matchFbWatch[1]}`;
  }

  return clean;
};
