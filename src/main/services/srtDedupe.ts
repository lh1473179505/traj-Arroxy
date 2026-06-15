// SRT deduplication for YouTube auto-captions.
// Algorithm lives in cueDedupe.ts; cue parsing is inlined here.

import {dedupeCues, formatTimecode, timecodeToMs, type Cue} from './cueDedupe.js'

const SRT_TIMECODE_RE = /^(\d+):(\d+):(\d+),(\d+) --> (\d+):(\d+):(\d+),(\d+)/
const INDEX_LINE_RE = /^\d+$/

function parseSrtTimecode(line: string): [number, number] | null {
	const m = SRT_TIMECODE_RE.exec(line)
	if (!m) return null
	return [timecodeToMs(m[1], m[2], m[3], m[4]), timecodeToMs(m[5], m[6], m[7], m[8])]
}

function formatSrt(cues: Iterable<Cue>): string {
	let i = 1
	let out = ''
	for (const c of cues) {
		out += `${i}\n${formatTimecode(c.start, ',')} --> ${formatTimecode(c.end, ',')}\n${c.text}\n\n`
		i++
	}
	return out.trimEnd()
}

function parseSrtCues(content: string): Cue[] {
	const rawLines = content.split('\n').map(l => l.replace(/\r$/, ''))
	// Track which non-empty lines follow a blank line (or file start) so we can
	// distinguish a genuine SRT sequence-number line from a number that is part
	// of a cue's text.  A sequence number only appears at the *start* of an SRT
	// block, i.e. after at least one blank line.
	const nonEmpty: string[] = []
	const afterBlank = new Set<number>()
	let prevBlank = true
	for (const l of rawLines) {
		if (l.trim().length === 0) {
			prevBlank = true
		} else {
			if (prevBlank) afterBlank.add(nonEmpty.length)
			nonEmpty.push(l)
			prevBlank = false
		}
	}
	const cues: Cue[] = []
	let i = 0
	while (i < nonEmpty.length) {
		const tc = parseSrtTimecode(nonEmpty[i])
		if (!tc) {
			i++
			continue
		}
		let textLines = ''
		let j = i + 1
		while (j < nonEmpty.length) {
			if (parseSrtTimecode(nonEmpty[j])) break
			// SRT index line (bare number) followed by a timecode signals a new cue
			// boundary — but only when the number appeared after a blank-line gap,
			// which is where a real sequence number lives.  A bare number inside a
			// cue's text (no preceding blank line) must be kept as content.
			if (afterBlank.has(j) && INDEX_LINE_RE.test(nonEmpty[j].trim()) && j + 1 < nonEmpty.length && parseSrtTimecode(nonEmpty[j + 1])) break
			textLines += nonEmpty[j] + '\n'
			j++
		}
		const text = textLines.trim()
		if (text.length > 0) cues.push({start: tc[0], end: tc[1], text})
		i = j
	}
	return cues
}

export function dedupeSrt(content: string): string {
	return formatSrt(dedupeCues(parseSrtCues(content)))
}
