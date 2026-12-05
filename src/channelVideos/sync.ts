import type { Payload, PayloadRequest } from 'payload'

import { matchVideo, parseFeed, sameSong, videoIdFromUrl, type FeedVideo } from './match'

// 새 영상을 가져올 유튜브 채널들. 각 채널의 일반 영상 최신 15개 피드(UULF 목록에는 쇼츠가 들어 있지 않다).
// 채널을 더하려면 채널 ID(UC…)의 앞 두 글자 UC를 UULF로 바꿔 넣는다.
export const CHANNELS = [
  { name: 'CUBIT MUSIC (@cubitmusic-enter)', feed: 'https://www.youtube.com/feeds/videos.xml?playlist_id=UULFX5DIoR5z5kPRTZD_03KGjw' },
  { name: 'CUBIT ENTERTAINMENT (@Cubit-Entertainment)', feed: 'https://www.youtube.com/feeds/videos.xml?playlist_id=UULF3WeKt2o2eia5YknuOlcxQA' },
]

// 모든 채널의 피드를 읽어 하나로 합친다 (같은 영상은 한 번만). 읽지 못한 채널은 failed에 이름을 남긴다.
export const readChannelFeeds = async (signal?: AbortSignal) => {
  const videos = new Map<string, FeedVideo>()
  const failed: string[] = []
  for (const channel of CHANNELS) {
    try {
      const response = await fetch(channel.feed, { cache: 'no-store', signal })
      if (!response.ok) throw new Error(String(response.status))
      for (const video of parseFeed(await response.text())) if (!videos.has(video.id)) videos.set(video.id, video)
    } catch (error) {
      failed.push(`${channel.name} (${error instanceof Error ? error.message : String(error)})`)
    }
  }
  return { videos: [...videos.values()], failed }
}

export const youtubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`

// 아티스트의 뮤직비디오 칸 맨 위에 영상을 넣는다.
// 곡 제목은 번역하지 않으므로 자동 번역을 다시 돌리지 않고, 다른 언어에서는 영어 칸의 제목이 그대로 보인다.
export const addVideoToArtist = async (args: {
  payload: Payload
  artistId: number
  url: string
  song: string
  releaseDate?: string | null
  req?: PayloadRequest
}) => {
  const { payload, artistId, url, song, releaseDate, req } = args
  const artist = await payload.findByID({ collection: 'artists', id: artistId, depth: 0, locale: 'en', draft: true, overrideAccess: true, req })
  if (artist._status === 'draft') throw new Error('이 아티스트에 게시하지 않은 수정 내용이 있어 영상을 넣지 않았습니다. 먼저 게시해 주세요.')
  const id = videoIdFromUrl(url)
  const videos = artist.videos ?? []
  if (videos.some((video) => videoIdFromUrl(video.youtubeUrl) === id)) return
  await payload.update({
    collection: 'artists',
    id: artistId,
    locale: 'en',
    overrideAccess: true,
    context: { translating: true },
    data: { videos: [{ title: song, youtubeUrl: url, releaseDate: releaseDate ?? undefined }, ...videos] },
    req,
  })
}

export const syncChannelVideos = async (payload: Payload) => {
  const { videos: feed, failed } = await readChannelFeeds()
  // 한 채널이라도 읽히면 그 채널은 처리하고, 모두 실패했을 때만 오류로 끝낸다
  if (failed.length === CHANNELS.length) throw new Error(`YouTube feeds failed: ${failed.join(', ')}`)

  const { docs: artists } = await payload.find({
    collection: 'artists',
    depth: 0,
    limit: 0,
    pagination: false,
    locale: 'en',
    overrideAccess: true,
    select: { name: true, searchNames: true, videos: true },
  })
  const { docs: reviews } = await payload.find({
    collection: 'channel-video-reviews',
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    select: { youtubeId: true },
  })
  const known = new Set([
    ...artists.flatMap((artist) => (artist.videos ?? []).map((video) => videoIdFromUrl(video.youtubeUrl))),
    ...reviews.map((review) => review.youtubeId),
  ])

  const review = (video: FeedVideo, reason: string, song: string, artistId?: number) =>
    payload.create({
      collection: 'channel-video-reviews',
      overrideAccess: true,
      data: {
        youtubeId: video.id,
        youtubeUrl: youtubeWatchUrl(video.id),
        youtubeTitle: video.title,
        publishedAt: video.published || undefined,
        reason,
        status: 'pending',
        songTitle: song || undefined,
        artist: artistId,
      },
    })

  const added: string[] = []
  const toReview: string[] = []
  for (const video of feed) {
    if (known.has(video.id)) continue
    const match = matchVideo(video, artists)
    if ('reason' in match) {
      await review(video, match.reason, match.song, match.artistId)
      toReview.push(video.id)
      continue
    }
    // 다른 채널에 올린 같은 곡일 수 있으니 두 번 넣지 않고 사람에게 넘긴다
    const artist = artists.find((a) => a.id === match.artistId)
    if (artist?.videos?.some((v) => sameSong(v.title, match.song))) {
      await review(video, `이 가수에게 같은 제목의 영상(${match.song})이 이미 있습니다. 다른 채널에 올린 같은 곡이면 "등록 안 함"으로 두세요`, match.song, match.artistId)
      toReview.push(video.id)
      continue
    }
    try {
      await addVideoToArtist({ payload, artistId: match.artistId, url: youtubeWatchUrl(video.id), song: match.song, releaseDate: video.published || null })
      added.push(video.id)
    } catch (error) {
      await review(video, error instanceof Error ? error.message : String(error), match.song, match.artistId)
      toReview.push(video.id)
    }
  }
  return { checked: feed.length, added, toReview, failed }
}
