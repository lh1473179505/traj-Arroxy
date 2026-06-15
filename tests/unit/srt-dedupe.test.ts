import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {dedupeSrt} from '@main/services/srtDedupe.js'

const FIXTURES = join(__dirname, '../fixtures/subtitles')

describe('dedupeSrt', () => {
	it('collapses YouTube rolling auto-caption cues to match the Parabolic reference', () => {
		const rolling = readFileSync(join(FIXTURES, 'copilot-died.en-rolling.srt'), 'utf8')
		const expected = readFileSync(join(FIXTURES, 'copilot-died.en-deduped.srt'), 'utf8').trim()

		const actual = dedupeSrt(rolling).trim()

		expect(actual).toBe(expected)
	})

	it('produces no overlapping cues — every cue starts strictly after the previous one ends', () => {
		const rolling = readFileSync(join(FIXTURES, 'copilot-died.en-rolling.srt'), 'utf8')

		const out = dedupeSrt(rolling)

		const timecodes = [...out.matchAll(/^(\d+):(\d+):(\d+),(\d+) --> (\d+):(\d+):(\d+),(\d+)/gm)]
		expect(timecodes.length).toBeGreaterThan(0)
		const toMs = (m: RegExpMatchArray, off: number): number => Number(m[off]) * 3600000 + Number(m[off + 1]) * 60000 + Number(m[off + 2]) * 1000 + Number(m[off + 3])

		let lastEnd = -1
		for (const m of timecodes) {
			const start = toMs(m, 1)
			const end = toMs(m, 5)
			expect(start).toBeGreaterThan(lastEnd)
			expect(end).toBeGreaterThanOrEqual(start)
			lastEnd = end
		}
	})

	it('returns empty string for empty input', () => {
		expect(dedupeSrt('')).toBe('')
	})

	it('does not crash on malformed input — entries without timecodes are skipped', () => {
		const garbage = 'not an srt\n\nrandom\n\nlines\n'
		expect(() => dedupeSrt(garbage)).not.toThrow()
	})

	it('preserves numeric-only subtitle text lines (e.g. "42") that are not cue boundaries', () => {
		const srt = [
			'1',
			'00:00:01,000 --> 00:00:04,000',
			'The answer is',
			'42',
			'',
			'2',
			'00:00:05,000 --> 00:00:08,000',
			'and counting',
			'',
		].join('\n')

		const result = dedupeSrt(srt)

		expect(result).toContain('The answer is\n42')
		expect(result).toContain('and counting')
	})
})
