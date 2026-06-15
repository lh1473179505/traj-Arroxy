// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {splitStderrLines} from '../../src/main/utils/process.js'

describe('splitStderrLines', () => {
	it('splits on \\n', () => {
		expect(splitStderrLines('line1\nline2\n')).toEqual(['line1', 'line2'])
	})

	it('splits on \\r\\n', () => {
		expect(splitStderrLines('line1\r\nline2\r\n')).toEqual(['line1', 'line2'])
	})

	it('splits on standalone \\r (Windows pipe line separator)', () => {
		expect(splitStderrLines('line1\rline2\r')).toEqual(['line1', 'line2'])
	})

	it('splits two lines joined only by \\r from a destination progress update', () => {
		const input = '[download]  45.2% of 120.00MiB at 10.00MiB/s ETA 00:06\r[download] Destination: video.mp4'
		expect(splitStderrLines(input)).toEqual([
			'[download]  45.2% of 120.00MiB at 10.00MiB/s ETA 00:06',
			'[download] Destination: video.mp4'
		])
	})

	it('handles a single line with trailing \\r', () => {
		expect(splitStderrLines('[download] Destination: out.mp4\r')).toEqual([
			'[download] Destination: out.mp4'
		])
	})

	it('drops empty lines after trim', () => {
		expect(splitStderrLines('  \n  \r  \r\n  ')).toEqual([])
	})

	it('handles mixed line endings in one buffer', () => {
		expect(splitStderrLines('a\nb\rc\r\nd')).toEqual(['a', 'b', 'c', 'd'])
	})

	it('returns empty array for empty string', () => {
		expect(splitStderrLines('')).toEqual([])
	})

	it('trims leading and trailing whitespace from each line', () => {
		expect(splitStderrLines('  hello  \n  world  ')).toEqual(['hello', 'world'])
	})
})
