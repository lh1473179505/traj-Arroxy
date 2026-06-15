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
	// First pass: build the non-empty line list while recording which entries
	// were preceded by at least one blank line in the original content.
	const rawLines = content.split('\n').map(l => l.replace(/\r$/, ''))
	const nonEmpty: string[] = []
	const prevBlank = new Set<number>() // indices in nonEmpty[] preceded by a blank line
	let lastWasBlank = true // treat file start as a virtual blank so the very first cue is detected
	for (const raw of rawLines) {
		if (raw.trim().length === 0) {
			lastWasBlank = true
		} else {
			if (lastWasBlank) prevBlank.add(nonEmpty.length)
			nonEmpty.push(raw)
			lastWasBlank = false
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
			// SRT index line (bare number) signals a new cue boundary only when
			// preceded by a blank line — i.e. standard SRT block structure.
			// Numbers that are part of the subtitle text (e.g. "42", "2024")
			// are NOT preceded by a blank line and must be kept as text.
			if (
				INDEX_LINE_RE.test(nonEmpty[j].trim()) &&
				prevBlank.has(j) &&
				j + 1 < nonEmpty.length &&
				parseSrtTimecode(nonEmpty[j + 1])
			) break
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
