import type {FormatOption} from './types.js'

function resolutionHeight(resolution: string): number {
	// 优先匹配带 p 后缀的 token（如 2160p、1080p60）
	const pToken = /(\d{3,4})p/i.exec(resolution)
	if (pToken) return Number.parseInt(pToken[1], 10)

	// WxH 形式取较小边作为高度（如 3840x2160 → 2160）
	const wxh = /(\d{3,5})\s*x\s*(\d{3,5})/i.exec(resolution)
	if (wxh) return Math.min(Number.parseInt(wxh[1], 10), Number.parseInt(wxh[2], 10))

	// 兜底：取第一个 3-4 位数字
	const m = /(\d{3,4})/.exec(resolution)
	return m ? Number.parseInt(m[1], 10) : 0
}

export function sortFormatsByQuality(formats: FormatOption[]): FormatOption[] {
	const video = formats.filter(f => !f.isAudioOnly)
	const audio = formats.filter(f => f.isAudioOnly)

	const sortedVideo = video.toSorted((a, b) => {
		const byResolution = resolutionHeight(b.resolution) - resolutionHeight(a.resolution)
		if (byResolution !== 0) return byResolution
		const byFps = (b.fps ?? 0) - (a.fps ?? 0)
		if (byFps !== 0) return byFps
		return (b.filesize ?? 0) - (a.filesize ?? 0)
	})

	const sortedAudio = audio.toSorted((a, b) => (b.abr ?? 0) - (a.abr ?? 0))

	return [...sortedVideo, ...sortedAudio]
}
