import { previewArtistMatches } from "./previewIdentity"

export function getUserDisplayName(user, fallbackName = "") {
  return user?.username || user?.name || fallbackName
}

export function getCurrentBuyerName(currentUser, defaultBuyer) {
  return getUserDisplayName(currentUser, defaultBuyer.name)
}

export function getCurrentArtistInfo({
  role = "buyer",
  currentUser = null,
  artists = [],
  defaultArtist,
}) {
  if (role !== "artist") {
    return defaultArtist
  }

  const artistName = getUserDisplayName(currentUser, defaultArtist.name)

  const matchedArtist = artists.find((artist) => import.meta.env.VITE_API_URL
    ? (artist.userId != null && String(artist.userId) === String(currentUser?.id)) || artist.name === artistName
    : previewArtistMatches(currentUser, artist))

  return {
    id: matchedArtist?.id || matchedArtist?._id || currentUser?.id || defaultArtist.id,
    userId: currentUser?.id,
    previousUsernames: currentUser?.previousUsernames || [],
    name: artistName,
  }
}