import type {FormatOption} from './types.js'

function resolutionHeight(resolution: string): number {
	// Prefer explicit "NNNNp" token (e.g. "2160p", "1080p", "2160p60 HDR")
	const pMatch = /(\d{3,5})p/.exec(resolution)
	if (pMatch) return Number.parseInt(pMatch[1], 10)
	// WxH form: take the smaller dimension as height
	const wxhMatch = /(\d{3,5})\s*[xX×]\s*(\d{3,5})/.exec(resolution)
	if (wxhMatch) return Math.min(Number.parseInt(wxhMatch[1], 10), Number.parseInt(wxhMatch[2], 10))
	// Fallback: first 3–4 digit number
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
